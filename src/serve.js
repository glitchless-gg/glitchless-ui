// `glitchless-ui serve`: the library as a web page on this computer, and `glitchless-ui export`: the same
// page as static files to host anywhere (GitHub Pages, S3), with only the games marked as the user's own.
//
// The server answers this computer only: it listens on 127.0.0.1 and a request has to name localhost as
// its host, so no other site can reach it under a name of its own. It only reads; changes go through the
// CLI or the MCP tools.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLibrary, resolveScreen, libraryPath } from './library.js';
import { listGames } from './search.js';
import { GROUPS } from './categories.js';

export const UI_PORT = 8792;
const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'ui');
const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

/** What the page reads: games, kinds of screen and screens, with picture URLs instead of paths. */
export function pageData(library, { ownOnly = false, forExport = false } = {}) {
  const lib = openLibrary(library);
  const games = listGames(library).filter((g) => !ownOnly || g.own).map(({ repo, art, ...g }) => ({
    ...g, art: Object.fromEntries(Object.entries(art || {}).map(([kind, rel]) => [kind, `pic/${g.id}/${rel}`])),
  }));
  const keep = new Set(games.map((g) => g.id));
  const screens = [];
  for (const [gameId, { screens: list }] of lib.games) {
    if (!keep.has(gameId)) continue;
    for (const s of list) {
      const r = resolveScreen(lib, gameId, s);
      screens.push({
        id: r.id, game: r.game, gameName: r.gameName, own: r.own, title: r.title, category: r.category,
        categoryName: r.categoryName, group: r.group, description: r.description, notes: r.notes, tags: r.tags,
        width: r.width, height: r.height, added: r.added,
        image: `pic/${gameId}/${s.image}`, preview: s.preview ? `pic/${gameId}/${s.preview}` : null,
        ...(forExport ? {} : { source: r.source }),
      });
    }
  }
  // site: an exported copy, whose visitors don't have the library, so its page copies a prompt that stands alone.
  return { generated: new Date().toISOString(), ...(forExport ? { site: true } : {}), groups: GROUPS.map((g) => ({ id: g.id, name: g.name, categories: g.categories.map(({ id, name, words }) => ({ id, name, words })) })), games, screens };
}

export function serve({ library, port = UI_PORT }) {
  const root = libraryPath(library);
  const server = http.createServer((req, res) => {
    const host = String(req.headers.host || '').replace(/:\d+$/, '');
    if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) { res.writeHead(403); return res.end('Forbidden'); }
    const url = new URL(req.url, 'http://localhost');
    const p = decodeURIComponent(url.pathname);
    if (p === '/api/library' || p === '/library.json') {
      res.writeHead(200, { 'content-type': TYPES['.json'], 'cache-control': 'no-store' });
      return res.end(JSON.stringify(pageData(root)));
    }
    if (p.startsWith('/pic/')) return sendFile(res, path.join(root, 'games'), p.slice('/pic/'.length));
    return sendFile(res, ASSETS, p === '/' ? 'index.html' : p.slice(1));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

function sendFile(res, base, rel) {
  const file = path.resolve(base, rel);
  if (!file.startsWith(path.resolve(base) + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end('Not found');
  }
  // no-cache: a page or picture replaced in the library shows on the next load.
  res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}

/** The page and the pictures as static files in `dir`. Only the user's own games unless `all`. */
export function exportSite(library, dir, { all = false } = {}) {
  const root = libraryPath(library);
  const data = pageData(root, { ownOnly: !all, forExport: true });
  fs.mkdirSync(dir, { recursive: true });
  copyDir(ASSETS, dir);
  let files = 0;
  const pictures = [...data.screens.flatMap((s) => [s.image, s.preview]), ...data.games.flatMap((g) => Object.values(g.art))];
  for (const rel of pictures) {
    if (!rel) continue;
    const to = path.join(dir, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(root, 'games', rel.slice('pic/'.length)), to);
    files++;
  }
  fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify(data, null, 2));
  return { dir: path.resolve(dir), games: data.games.length, screens: data.screens.length, pictures: files, leftOut: all ? 0 : listGames(root).filter((g) => !g.own).map((g) => g.id) };
}
