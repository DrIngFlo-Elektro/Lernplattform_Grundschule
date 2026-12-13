#!/usr/bin/env node
/* Kleiner Webserver zum Entwickeln am PC, ohne weitere Programme.
   node tools/serve.mjs          zeigt lernwelt/ direkt an (ohne Offline-Speicher, Änderungen sofort sichtbar)
   node tools/serve.mjs --dist   baut erst und zeigt dann die fertige App mit Offline-Speicher und Updates
   Optionen: --port 8080 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dist = args.includes('--dist');
const port = Number(args[args.indexOf('--port') + 1]) || 8080;
if (dist) execFileSync(process.execPath, [join(root, 'tools/build.mjs')], { stdio: 'inherit' });
const base = join(root, dist ? 'dist' : 'lernwelt');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(base, path));
    if (!file.startsWith(base + sep)) { res.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) { res.writeHead(301, { Location: path + '/' }).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nicht gefunden'); }
}).listen(port, () => {
  console.log(`Lernwelt läuft: http://localhost:${port}/  (${dist ? 'fertige App mit Offline-Speicher' : 'Entwicklung'})`);
  for (const list of Object.values(networkInterfaces())) for (const n of list || []) if (n.family === 'IPv4' && !n.internal) console.log(`Im WLAN, z. B. vom Tablet: http://${n.address}:${port}/  (ohne Offline-Speicher, der braucht https)`);
  console.log('Beenden mit Strg+C');
});
