import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3456;
const DATA_PATH = path.join(__dirname, 'data', 'fortunes.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

let fortunes = [];
try {
  const raw = fs.readFileSync(DATA_PATH, 'utf8');
  fortunes = JSON.parse(raw);
  console.log(`Loaded ${fortunes.length} Fal-e Hafez entries.`);
} catch (err) {
  console.error('Failed to load data/fortunes.json. Run "npm run build-data" first.', err.message);
  process.exit(1);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.gltf', '.glb', '.bin', '.svg', '.wasm']);

function sendStaticFile(req, res, filePath, cacheControl = 'public, max-age=86400') {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const acceptGzip = (req.headers['accept-encoding'] || '').includes('gzip');

    if (acceptGzip && COMPRESSIBLE_EXTS.has(ext) && content.length > 1024) {
      zlib.gzip(content, (zErr, zipped) => {
        if (zErr) {
          res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': cacheControl });
          res.end(content);
          return;
        }
        res.writeHead(200, {
          'Content-Type': mime,
          'Content-Encoding': 'gzip',
          'Cache-Control': cacheControl,
          Vary: 'Accept-Encoding',
        });
        res.end(zipped);
      });
      return;
    }

    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': cacheControl });
    res.end(content);
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
  });
  res.end(JSON.stringify(data));
}

function getRandomFortune() {
  const idx = Math.floor(Math.random() * fortunes.length);
  return fortunes[idx];
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  // Direct random link: redirects to /?id=<random> with no-store so every click gives a new fortune
  if (pathname === '/random') {
    const f = getRandomFortune();
    res.writeHead(302, {
      Location: `/?id=${f.id}`,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
    res.end();
    return;
  }

  if (pathname === '/api/random') {
    const f = getRandomFortune();
    sendJson(res, 200, { total: fortunes.length, fortune: f });
    return;
  }

  if (pathname === '/api/stats') {
    sendJson(res, 200, { total: fortunes.length });
    return;
  }

  if (pathname.startsWith('/api/fortune/')) {
    const idStr = pathname.slice('/api/fortune/'.length);
    const id = Number(idStr);
    const found = fortunes.find((f) => f.id === id);
    if (!found) {
      sendJson(res, 404, { error: 'فال مورد نظر یافت نشد' });
      return;
    }
    sendJson(res, 200, { total: fortunes.length, fortune: found });
    return;
  }

  // Serve Three.js locally from node_modules/three
  if (pathname.startsWith('/vendor/three/')) {
    const rel = pathname.slice('/vendor/three/'.length);
    const threeBase = path.resolve(__dirname, 'node_modules', 'three');
    const resolvedThree = path.resolve(threeBase, rel);
    if (!resolvedThree.startsWith(threeBase)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    sendStaticFile(req, res, resolvedThree, 'public, max-age=604800');
    return;
  }

  // Static files
  let filePath = pathname === '/' ? path.join(PUBLIC_DIR, 'index.html') : path.join(PUBLIC_DIR, pathname);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const cache = pathname === '/' ? 'no-cache' : 'public, max-age=86400';
  sendStaticFile(req, res, resolved, cache);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Fal-e Hafez server running at http://localhost:${PORT}`);
  console.log(`Random fortune link: http://localhost:${PORT}/random`);
});
