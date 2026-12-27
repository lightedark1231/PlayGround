#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)}"
PROJECT_DIR="$(cd "$PROJECT_DIR" && pwd -P)"
export PROJECT_DIR
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }

cd "$PROJECT_DIR"
echo "Preparing Azure Dawn in $PROJECT_DIR"
/usr/bin/time -p npm install --no-audit --no-fund
/usr/bin/time -p mkdir -p "$PROJECT_DIR/dist"
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/game.js" "$PROJECT_DIR/dist/"
if [[ -d "$PROJECT_DIR/assets" ]]; then
  /usr/bin/time -p cp -R "$PROJECT_DIR/assets" "$PROJECT_DIR/dist/assets"
fi
/usr/bin/time -p tee "$PROJECT_DIR/dist/server.js" >/dev/null <<'SERVER'
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const port = Number(process.env.PORT || 3000);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(error.code === 'ENOENT' ? 404 : 500).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => console.log(`Azure Dawn static server listening on ${port}`));
SERVER

/usr/bin/time -p node -e 'const fs=require("node:fs");const path=require("node:path");const project=process.env.PROJECT_DIR;const directory=path.join(project,"dist");fs.mkdirSync("/home/runner/work/_temp/omgithub-web",{recursive:true});fs.writeFileSync("/home/runner/work/_temp/omgithub-web/deployment-output.json",JSON.stringify({project,directory},null,2)+"\n");'
cd "$PROJECT_DIR/dist"
echo "Serving built static files on port $PORT (foreground)."
/usr/bin/time -p env PORT="$PORT" node server.js
