// The library on disk: plain files a person can read, back up or keep in git.
//
//   <library>/library.json                 { "format": 1 }
//   <library>/games/<game>/game.json        the game: name, genre, style, platforms, whose it is
//   <library>/games/<game>/screens.json     { "screens": [ ...entries ] }
//   <library>/games/<game>/screens/         the pictures, and a .preview.png beside each PNG
//   <library>/games/<game>/art/             the game's cover, hero and logo pictures
//   <library>/.trash/                       what `remove` took out
//
// The library is $GLITCHLESS_UI_LIBRARY, or ~/.glitchless-ui. One library holds all of a person's games,
// so any project's agent can look up a screen from another game.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { imageInfo, previewPng } from './png.js';
import { category as categoryOf } from './categories.js';

export const FORMAT = 1;
export const PREVIEW_WIDTH = 960;

export class Problem extends Error {}

export function libraryPath(given) {
  return path.resolve(given || process.env.GLITCHLESS_UI_LIBRARY || path.join(os.homedir(), '.glitchless-ui'));
}

export function slug(text) {
  const s = String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length <= 60) return s;
  // A long title is cut after its last whole word that fits, never mid-word.
  const cut = s.slice(0, 61).lastIndexOf('-');
  return cut > 20 ? s.slice(0, cut) : s.slice(0, 60).replace(/-+$/, '');
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw new Problem(`${file} is not valid JSON: ${e.message}`);
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n');
  fs.renameSync(tmp, file);
}

function ensureRoot(root) {
  fs.mkdirSync(path.join(root, 'games'), { recursive: true });
  const meta = path.join(root, 'library.json');
  if (!fs.existsSync(meta)) writeJson(meta, { format: FORMAT });
}

const list = (v) => (v == null ? undefined : (Array.isArray(v) ? v : String(v).split(',')).map((s) => String(s).trim()).filter(Boolean));

/** Every game and its screens. */
export function openLibrary(root) {
  root = libraryPath(root);
  const games = new Map();
  const dir = path.join(root, 'games');
  if (fs.existsSync(dir)) {
    for (const id of fs.readdirSync(dir).sort()) {
      const gameDir = path.join(dir, id);
      if (!fs.statSync(gameDir).isDirectory()) continue;
      const game = { id, name: id, own: true, ...readJson(path.join(gameDir, 'game.json'), {}) };
      const screens = readJson(path.join(gameDir, 'screens.json'), { screens: [] }).screens || [];
      games.set(id, { game, screens, dir: gameDir });
    }
  }
  return { root, games };
}

const GAME_FIELDS = ['name', 'description', 'engine', 'resolution', 'url', 'repo', 'year'];
const GAME_LISTS = ['genre', 'style', 'platforms', 'input'];

/** Make the game, or change the fields given. `own: false` marks another studio's game kept for reference. */
export function setGame(root, id, fields = {}) {
  root = libraryPath(root);
  id = slug(id);
  if (!id) throw new Problem('A game needs an id: letters, digits and dashes.');
  ensureRoot(root);
  const file = path.join(root, 'games', id, 'game.json');
  const game = readJson(file, { id, name: id, own: true });
  for (const k of GAME_FIELDS) if (fields[k] != null && fields[k] !== '') game[k] = k === 'repo' ? path.resolve(String(fields[k])) : fields[k];
  for (const k of GAME_LISTS) { const v = list(fields[k]); if (v) game[k] = v; }
  if (fields.own != null) game.own = Boolean(fields.own);
  game.id = id;
  writeJson(file, game);
  const screens = path.join(root, 'games', id, 'screens.json');
  if (!fs.existsSync(screens)) writeJson(screens, { screens: [] });
  let result = game;
  for (const kind of ART_KINDS) if (fields[kind]) result = setGameArt(root, id, kind, String(fields[kind]));
  return result;
}

/**
 * The game's own pictures, shown on the library's home page: `cover`, a card with its name (a store capsule,
 * about 16:9); `hero`, a wide picture with no words (the banner); `logo`, its name on a clear background,
 * laid over the hero.
 */
export const ART_KINDS = ['cover', 'hero', 'logo'];

export function setGameArt(root, id, kind, file) {
  root = libraryPath(root);
  if (!ART_KINDS.includes(kind)) throw new Problem(`A game's art is its ${ART_KINDS.join(', ')}.`);
  if (!file || !fs.existsSync(file)) throw new Problem(`No picture at ${file}.`);
  const buf = fs.readFileSync(file);
  const info = imageInfo(buf);
  if (!info) throw new Problem(`${file} is not a PNG, JPEG, GIF or WebP picture.`);
  id = slug(id);
  const gameFile = path.join(root, 'games', id, 'game.json');
  if (!fs.existsSync(gameFile)) setGame(root, id);
  const dir = path.join(root, 'games', id, 'art');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (f.startsWith(`${kind}.`)) fs.rmSync(path.join(dir, f));
  const rel = `art/${kind}${{ png: '.png', jpeg: '.jpg', gif: '.gif', webp: '.webp' }[info.type]}`;
  fs.writeFileSync(path.join(root, 'games', id, rel), buf);
  const game = readJson(gameFile, { id, name: id, own: true });
  game.art = { ...(game.art || {}), [kind]: rel };
  writeJson(gameFile, game);
  return game;
}

function saveScreens(root, gameId, screens) {
  writeJson(path.join(root, 'games', gameId, 'screens.json'), { screens });
}

function codeList(code) {
  if (!code) return undefined;
  return (Array.isArray(code) ? code : [code]).map((c) => {
    if (typeof c === 'object') return { path: String(c.path), ...(c.what ? { what: String(c.what) } : {}) };
    const s = String(c); const i = s.indexOf(':');
    return i > 0 ? { path: s.slice(0, i), what: s.slice(i + 1).trim() } : { path: s };
  }).filter((c) => c.path);
}

/**
 * Copy a picture into the library as a screen of `game`, with what it is.
 * Required: file, game, title, category. Wanted: description (what the screen shows and how it works),
 * notes (what is good about it, what to copy), tags, code (the files that draw it, relative to the game's repo).
 */
export function addScreen(root, entry) {
  root = libraryPath(root);
  const { file, replace } = entry;
  if (!file || !fs.existsSync(file)) throw new Problem(`No picture at ${file}.`);
  const buf = fs.readFileSync(file);
  const info = imageInfo(buf);
  if (!info) throw new Problem(`${file} is not a PNG, JPEG, GIF or WebP picture.`);
  if (!entry.game) throw new Problem('Say which game the screen is from (--game).');
  if (!entry.title) throw new Problem('A screen needs a title (--title).');
  if (!entry.category) throw new Problem('A screen needs a category (--category); `glitchless-ui categories` lists them.');
  const lib = openLibrary(root);
  const gameId = slug(entry.game);
  if (!lib.games.has(gameId)) setGame(root, gameId, entry.gameFields || {});
  const { screens } = openLibrary(root).games.get(gameId);
  let id = slug(entry.id || entry.title);
  if (!id) throw new Problem('The title gives no usable id; pass --id.');
  const existing = screens.findIndex((s) => s.id === id);
  if (existing >= 0 && !replace) throw new Problem(`${gameId}/${id} is already in the library. Pass --replace to change it, or another --id.`);

  const dir = path.join(root, 'games', gameId, 'screens');
  fs.mkdirSync(dir, { recursive: true });
  const ext = { png: '.png', jpeg: '.jpg', gif: '.gif', webp: '.webp' }[info.type];
  const old = existing >= 0 ? screens[existing] : null;
  if (old) for (const f of [old.image, old.preview]) if (f) fs.rmSync(path.join(root, 'games', gameId, f), { force: true });
  const image = `screens/${id}${ext}`;
  fs.writeFileSync(path.join(root, 'games', gameId, image), buf);
  let preview = null;
  if (info.type === 'png' && info.width > PREVIEW_WIDTH) {
    const small = previewPng(buf, PREVIEW_WIDTH);
    if (small) { preview = `screens/${id}.preview.png`; fs.writeFileSync(path.join(root, 'games', gameId, preview), small); }
  }
  const today = new Date().toISOString().slice(0, 10);
  const screen = {
    id,
    title: String(entry.title),
    category: String(entry.category),
    description: entry.description ? String(entry.description) : (old?.description || ''),
    notes: entry.notes ? String(entry.notes) : (old?.notes || ''),
    tags: list(entry.tags) || old?.tags || [],
    code: codeList(entry.code) || old?.code || [],
    image,
    preview,
    width: info.width,
    height: info.height,
    source: entry.source || old?.source || { file: path.basename(file) },
    added: old?.added || today,
    ...(old ? { updated: today } : {}),
  };
  if (existing >= 0) screens[existing] = screen; else screens.push(screen);
  saveScreens(root, gameId, screens);
  return resolveScreen(openLibrary(root), gameId, screen);
}

/** Change an entry's words (title, category, description, notes, tags, code) without a new picture. */
export function updateScreen(root, fullId, fields) {
  root = libraryPath(root);
  const lib = openLibrary(root);
  const { game, screen, screens } = find(lib, fullId);
  for (const k of ['title', 'category', 'description', 'notes']) if (fields[k] != null) screen[k] = String(fields[k]);
  const tags = list(fields.tags); if (tags) screen.tags = tags;
  const code = codeList(fields.code); if (code) screen.code = code;
  screen.updated = new Date().toISOString().slice(0, 10);
  saveScreens(root, game.id, screens);
  return resolveScreen(openLibrary(root), game.id, screen);
}

/** Take an entry out; its files go to <library>/.trash. */
export function removeScreen(root, fullId) {
  root = libraryPath(root);
  const lib = openLibrary(root);
  const { game, screen, screens } = find(lib, fullId);
  const trash = path.join(root, '.trash', `${new Date().toISOString().replace(/[:.]/g, '-')}-${game.id}-${screen.id}`);
  fs.mkdirSync(trash, { recursive: true });
  for (const f of [screen.image, screen.preview]) {
    if (f && fs.existsSync(path.join(root, 'games', game.id, f))) fs.renameSync(path.join(root, 'games', game.id, f), path.join(trash, path.basename(f)));
  }
  writeJson(path.join(trash, 'entry.json'), screen);
  saveScreens(root, game.id, screens.filter((s) => s !== screen));
  return { removed: `${game.id}/${screen.id}`, trash };
}

function find(lib, fullId) {
  const [gameId, id] = String(fullId).split('/');
  const g = lib.games.get(gameId);
  const screen = g?.screens.find((s) => s.id === id);
  if (!screen) throw new Problem(`No screen ${fullId} in the library. Ids look like <game>/<screen>; \`glitchless-ui search\` finds them.`);
  return { game: g.game, screen, screens: g.screens };
}

/** An entry with absolute paths: its picture, its preview, and its code files in the game's repo. */
export function resolveScreen(lib, gameId, screen) {
  const g = lib.games.get(gameId);
  const dir = path.join(lib.root, 'games', gameId);
  const cat = categoryOf(screen.category);
  return {
    id: `${gameId}/${screen.id}`,
    game: gameId,
    gameName: g.game.name,
    own: g.game.own !== false,
    title: screen.title,
    category: screen.category,
    categoryName: cat.name,
    group: cat.groupName,
    description: screen.description || '',
    notes: screen.notes || '',
    tags: screen.tags || [],
    image: path.join(dir, screen.image),
    preview: screen.preview ? path.join(dir, screen.preview) : null,
    width: screen.width, height: screen.height,
    code: (screen.code || []).map((c) => ({ ...c, ...(g.game.repo ? { file: path.join(g.game.repo, c.path) } : {}) })),
    source: screen.source || null,
    added: screen.added, ...(screen.updated ? { updated: screen.updated } : {}),
  };
}

export function getScreen(root, fullId) {
  const lib = openLibrary(root);
  const { game, screen } = find(lib, fullId);
  return resolveScreen(lib, game.id, screen);
}

/**
 * Add a folder of captures, described by a map file:
 *   { "game": { ...game fields }, "source": { "how": "...", "commit": "..." },
 *     "screens": { "<file name without extension>": { "title", "category", "description", "notes", "tags", "code", "id" } } }
 * A picture the map doesn't name is left out and listed. A screen already in the library is replaced.
 */
export function importFolder(root, folder, map, gameId) {
  root = libraryPath(root);
  gameId = slug(gameId || map.game?.id);
  if (!gameId) throw new Problem('Say which game the captures are from (--game, or "game": { "id" } in the map).');
  setGame(root, gameId, map.game || {});
  const added = [], skipped = [];
  const files = fs.readdirSync(folder).filter((f) => /\.(png|jpe?g|gif|webp)$/i.test(f) && !f.includes('.preview.')).sort();
  for (const f of files) {
    const stem = f.replace(/\.[^.]+$/, '');
    const m = map.screens?.[stem];
    if (!m) { skipped.push(f); continue; }
    const source = { ...(map.source || {}), ...(m.source || {}), file: f };
    added.push(addScreen(root, { ...m, file: path.join(folder, f), game: gameId, source, replace: true }));
  }
  const missing = Object.keys(map.screens || {}).filter((stem) => !files.some((f) => f.replace(/\.[^.]+$/, '') === stem));
  return { game: gameId, added, skipped, missing };
}
