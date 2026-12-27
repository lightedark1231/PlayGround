#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the source tree.}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node <<'NODE'
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const runtime = path.join(process.env.HOME || '', '.local/share/omgithub-playwright');
const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
const playwrightPath = path.join(runtime, 'node_modules', 'playwright');
const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;

function fail(message, code = 1) {
  console.error(message);
  process.exitCode = code;
}
function infrastructure(error) {
  return error && (error.name === 'TimeoutError' || /net::ERR_|browser.*(closed|disconnected|launch)|target closed|connection refused|socket hang up|econnreset|enotfound|eai_again/i.test(`${error.name || ''} ${error.message || error}`));
}
async function main() {
  let target;
  try { target = new URL(url); }
  catch (error) { fail(`Invalid CAPTURE_URL: ${error.message}`); return; }
  if (!['http:', 'https:'].includes(target.protocol)) { fail('CAPTURE_URL must use HTTP or HTTPS.'); return; }
  if (!path.isAbsolute(output)) { fail('CAPTURE_DIR must be an absolute path.'); return; }

  let chromium;
  let launchOptions;
  try {
    chromium = require(playwrightPath).chromium;
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    launchOptions = { ...(config.browser?.launchOptions || {}), timeout: 30000 };
    if (process.platform === 'linux') {
      const displayFile = path.join(runtime, 'display');
      if (fs.existsSync(displayFile)) process.env.DISPLAY ||= `:${fs.readFileSync(displayFile, 'utf8').trim()}`;
    }
  } catch (error) {
    fail(`Browser capture setup failed: ${error.message}`, 75);
    return;
  }

  let browser;
  let failure = null;
  const renderingDefects = [];
  try {
    try { browser = await chromium.launch(launchOptions); }
    catch (error) { fail(`Could not launch capture browser: ${error.message}`, 75); return; }

    for (const view of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile', width: 390, height: 844 }
    ]) {
      let page;
      try {
        page = await browser.newPage({ viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1, isMobile: view.name === 'mobile', hasTouch: view.name === 'mobile' });
        page.setDefaultTimeout(30000);
        const defects = [];
        page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`));
        page.on('response', response => {
          if (response.status() >= 400 && new URL(response.url()).origin === target.origin) {
            defects.push(`HTTP ${response.status()} loading ${response.url()}`);
          }
        });
        let response;
        try { response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }); }
        catch (error) {
          if (infrastructure(error)) { fail(`Temporary navigation/browser failure at ${url}: ${error.message}`, 75); return; }
          throw error;
        }
        if (!response || !response.ok()) {
          const status = response?.status();
          const code = !response || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1;
          fail(`Preview navigation returned HTTP ${status ?? 'no response'} for ${url}`, code);
          return;
        }
        try {
          await page.waitForFunction(() => {
            if (document.readyState !== 'complete' || !document.body) return false;
            const bodyText = (document.body.innerText || '').trim();
            const canvas = [...document.querySelectorAll('canvas')].some(node => {
              const rect = node.getBoundingClientRect();
              return node.width > 0 && node.height > 0 && rect.width > 0 && rect.height > 0;
            });
            return bodyText.length > 0 || canvas;
          }, { timeout: 30000 });
        } catch (error) {
          if (error.name === 'TimeoutError') throw new Error(`No rendered content appeared in the ${view.name} viewport within 30 seconds.`);
          throw error;
        }
        await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 10000 });
        await page.waitForTimeout(1000);
        const rendered = await page.evaluate(() => {
          const bodyText = (document.body.innerText || '').trim();
          const canvas = [...document.querySelectorAll('canvas')].some(node => {
            const rect = node.getBoundingClientRect();
            return node.width > 0 && node.height > 0 && rect.width > 0 && rect.height > 0;
          });
          return { bodyText, canvas };
        });
        if (!rendered.bodyText && !rendered.canvas) throw new Error(`No rendered content detected in ${view.name} viewport.`);
        const screenshot = path.join(output, `final-${view.name}.png`);
        await page.screenshot({ path: screenshot, fullPage: false, timeout: 30000 });
        console.log(`Saved ${screenshot} (${view.width}x${view.height}) from ${url}`);
        if (defects.length) renderingDefects.push(`${view.name}: ${defects.join('; ')}`);
      } catch (error) {
        if (infrastructure(error)) { fail(`Temporary browser/capture failure (${view.name}): ${error.message}`, 75); return; }
        throw error;
      } finally {
        await page?.close().catch(() => {});
      }
    }
  } catch (error) {
    failure = error;
  } finally {
    if (browser) {
      try { await browser.close(); }
      catch (error) { if (!failure) fail(`Could not close capture browser: ${error.message}`, 75); }
    }
  }
  if (failure) fail(`Capture/rendering defect: ${failure.stack || failure.message || failure}`);
  if (renderingDefects.length) fail(`Capture/rendering defects: ${renderingDefects.join(' | ')}`);
}

main().catch(error => fail(`Capture script defect: ${error.stack || error.message || error}`));
NODE
