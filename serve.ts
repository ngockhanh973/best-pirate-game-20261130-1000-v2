// Dev-only static server for the game/ folder (Node 22, stdlib only).
// Lets the entry be played locally with no build step:
//
//   node serve.ts --port 8901
//
// The graded game is plain static files; this server never ships with it.
import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = resolve(fileURLToPath(new URL('./game', import.meta.url)));

function pickPort(argv: string[]): number {
  for (let i = 0; i < argv.length - 1; i += 1) {
    if (argv[i] === '--port') {
      const n = Number(argv[i + 1]);
      if (Number.isInteger(n) && n > 0 && n < 65536) return n;
    }
  }
  return 8080;
}

function mimeFor(file: string): string {
  switch (extname(file).toLowerCase()) {
    case '.html': return 'text/html; charset=utf-8';
    case '.js':
    case '.mjs': return 'text/javascript; charset=utf-8';
    case '.css': return 'text/css; charset=utf-8';
    case '.json': return 'application/json; charset=utf-8';
    case '.png': return 'image/png';
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    case '.svg': return 'image/svg+xml';
    default: return 'application/octet-stream';
  }
}

function safeJoin(base: string, rel: string): string | null {
  const cleaned = rel.split('/').filter((part) => part !== '' && part !== '.' && part !== '..').join('/');
  const target = join(base, cleaned);
  if (target !== base && !target.startsWith(base + '/')) return null;
  return target;
}

const server = createServer((req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  const rel = decodeURIComponent(path === '/' ? 'index.html' : path.slice(1));
  const file = safeJoin(gameDir, rel);
  if (file === null) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  let info;
  try {
    info = statSync(file);
  } catch {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  if (info.isDirectory()) {
    const dir = path.endsWith('/') ? path : path + '/';
    res.writeHead(302, { Location: dir + 'index.html' });
    res.end();
    return;
  }
  const body = readFileSync(file);
  res.writeHead(200, { 'Content-Type': mimeFor(file), 'Content-Length': body.length });
  res.end(body);
});

const port = pickPort(process.argv.slice(2));
server.listen(port, () => {
  console.log(`TIDEWRAKE v2 dev server: http://localhost:${port}/`);
});
