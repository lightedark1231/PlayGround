#!/usr/bin/env node
// Verifies that the production web build and the published Android APK are complete.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const problems = [];
const ok = (msg) => console.log(`  ✓ ${msg}`);
const bad = (msg) => { problems.push(msg); console.error(`  ✗ ${msg}`); };

function listFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
}

/** Minimal ZIP central-directory reader (no dependencies, works in CI). */
function readZipEntries(buffer) {
  const EOCD = 0x06054b50;
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
    if (buffer.readUInt32LE(i) === EOCD) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a ZIP archive (missing end-of-central-directory record)');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('Corrupt ZIP central directory');
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const uncompressedSize = buffer.readUInt32LE(offset + 24);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.subarray(offset + 46, offset + 46 + nameLen).toString('utf8');
    entries.set(name, { method, compressedSize, uncompressedSize, localOffset });
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function readZipEntry(buffer, entries, name) {
  const entry = entries.get(name);
  if (!entry) return null;
  if (entry.method !== 0 && entry.method !== 8) throw new Error(`Entry ${name} uses unsupported compression (method ${entry.method})`);
  const localNameLen = buffer.readUInt16LE(entry.localOffset + 26);
  const localExtraLen = buffer.readUInt16LE(entry.localOffset + 28);
  const start = entry.localOffset + 30 + localNameLen + localExtraLen;
  const raw = buffer.subarray(start, start + entry.compressedSize);
  return entry.method === 8 ? zlib.inflateRawSync(raw) : raw;
}

console.log('Verifying Duskblade build…');

// ── Web bundle ──────────────────────────────────────────────────────────────
const indexPath = path.join(dist, 'index.html');
const index = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';
if (!index) bad('dist/index.html is missing');
else ok('dist/index.html exists');

if (index) {
  const refs = [...index.matchAll(/(?:src|href)="\.\/([^"#?]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith('data:'));
  const missing = [...new Set(refs)].filter((rel) => !fs.existsSync(path.join(dist, rel)));
  if (missing.length) bad(`index.html references missing files: ${missing.join(', ')}`);
  else ok(`index.html references ${new Set(refs).size} local files, all present`);
  for (const needle of ['id="touch-controls"', 'class="dpad"', 'data-action="attack"', 'id="apk-download"']) {
    if (!index.includes(needle)) bad(`index.html is missing expected UI markup: ${needle}`);
  }
  ok('PlayStation-style touch pad and APK link are present in the built HTML');
}

const publicAssets = listFiles(path.join(root, 'public/assets'));
for (const rel of publicAssets) {
  const a = path.join(root, 'public/assets', rel);
  const b = path.join(dist, 'assets', rel);
  if (!fs.existsSync(b) || fs.statSync(a).size !== fs.statSync(b).size) bad(`dist/assets/${rel} is missing or truncated`);
}
if (publicAssets.length) ok(`All ${publicAssets.length} Quaternius GLB assets were copied to dist/assets`);

// ── Published APK + manifest ────────────────────────────────────────────────
const apkPath = path.join(dist, 'downloads/duskblade.apk');
const publicApk = path.join(root, 'public/downloads/duskblade.apk');
const jsonPath = path.join(dist, 'downloads/apk.json');
if (!fs.existsSync(apkPath)) bad('dist/downloads/duskblade.apk is missing');
if (!fs.existsSync(publicApk)) bad('public/downloads/duskblade.apk is missing');

if (fs.existsSync(apkPath) && fs.existsSync(publicApk)) {
  const apk = fs.readFileSync(apkPath);
  if (fs.existsSync(publicApk) && !apk.equals(fs.readFileSync(publicApk))) bad('public and dist APK copies differ');
  if (apk.subarray(0, 2).toString('latin1') !== 'PK') bad('APK does not start with a ZIP signature');
  try {
    const entries = readZipEntries(apk);
    ok(`APK is a valid ZIP archive: ${(apk.length / 1048576).toFixed(1)} MB, ${entries.size} entries`);
    for (const required of ['AndroidManifest.xml', 'classes.dex', 'resources.arsc', 'assets/www/index.html']) {
      if (!entries.has(required)) bad(`APK is missing ${required}`);
    }
    ok('APK contains AndroidManifest.xml, classes.dex, resources.arsc and assets/www/index.html');
    if ([...entries.keys()].some((name) => name.startsWith('assets/www/downloads/'))) {
      bad('APK embeds the APK download directory (recursive bloat)');
    } else ok('APK does not embed the APK download directory');

    // Every built web asset (except downloads) must be bundled inside the APK.
    const distFiles = listFiles(dist).filter((rel) => !rel.startsWith('downloads/'));
    const missingInApk = distFiles.filter((rel) => !entries.has(`assets/www/${rel}`));
    if (missingInApk.length) bad(`APK is missing web build files: ${missingInApk.slice(0, 8).join(', ')}`);
    else ok(`All ${distFiles.length} web build files are bundled inside the APK`);

    // AndroidManifest is binary XML; check its UTF-16 string pool for package/activity/asset host.
    const manifest = readZipEntry(apk, entries, 'AndroidManifest.xml');
    if (manifest) {
      const text = manifest.toString('utf16le') + manifest.toString('latin1');
      for (const needle of ['MainActivity', 'com.duskblade.hollowvigil']) {
        if (!text.includes(needle)) bad(`AndroidManifest.xml does not declare ${needle}`);
      }
      ok('AndroidManifest.xml declares com.duskblade.hollowvigil / MainActivity');
    }
  } catch (error) {
    bad(`APK cannot be read: ${error.message}`);
  }

  if (fs.existsSync(jsonPath)) {
    try {
      const info = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (info.bytes !== apk.length) bad(`apk.json size (${info.bytes}) does not match APK (${apk.length})`);
      else ok(`apk.json matches APK (${info.sizeLabel}, v${info.version})`);
    } catch (error) {
      bad(`dist/downloads/apk.json is invalid JSON: ${error.message}`);
    }
  } else bad('dist/downloads/apk.json is missing');
}

if (problems.length) {
  console.error(`\nBuild verification failed with ${problems.length} problem(s).`);
  process.exit(1);
}
console.log('\nBuild verification passed.');
