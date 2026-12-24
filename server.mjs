import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

function parsePort() {
  const argIdx = process.argv.findIndex((a) => a === '--port' || a === '-p');
  if (argIdx !== -1 && process.argv[argIdx + 1]) {
    const p = Number(process.argv[argIdx + 1]);
    if (Number.isInteger(p) && p > 0) return p;
  }
  const envPort = Number(process.env.PORT);
  if (Number.isInteger(envPort) && envPort > 0) return envPort;
  return 5173;
}

const server = http.createServer((req, res) => {
  try {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    let reqPath = decodeURIComponent(urlObj.pathname);
    if (reqPath === '/') reqPath = '/index.html';

    // Prevent directory traversal across OSes (Windows & POSIX)
    const safeRel = path.normalize(reqPath).replace(/^([/\\])+/, '');
    const filePath = path.resolve(ROOT, safeRel);
    const rel = path.relative(ROOT, filePath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('403 Forbidden');
      return;
    }

    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const cacheControl = ext === '.webp' || ext === '.png' ? 'public, max-age=3600' : 'no-cache';

      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': stat.size,
        'Cache-Control': cacheControl
      });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      stream.pipe(res);
    });
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('400 Bad Request');
  }
});

let currentPort = parsePort();

function listenOn(port) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < 65535) {
      listenOn(port + 1);
    } else {
      console.error('Failed to start server:', err);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', () => {
    console.log('');
    console.log('  UNO!™ Show \'Em No Mercy Plus — Dev Server');
    console.log(`  ➜  Local: http://localhost:${port}/`);
    console.log('  Press Ctrl+C to stop');
    console.log('');
  });
}

listenOn(currentPort);
