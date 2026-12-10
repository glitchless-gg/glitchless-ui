// Finding screens from plain words: "talking scene in my tactics game", "level up", "shop with a
// compare panel". A word counts most where it names the kind of screen (its category and that
// category's words), then the title, the tags, the game, the group, the description and the notes.
// Only the screens named by the most query words (by kind, title, tags, game or group) are listed, and a kind
// said whole ("level up", "battle scene") beats any. The description and the notes only find screens when no
// screen is named, so a passing mention ("a town with a shop") never makes a list.

import { CATEGORIES, category as categoryOf, findCategory } from './categories.js';
import { openLibrary, resolveScreen, slug } from './library.js';

const STOP = new Set(['a', 'an', 'the', 'in', 'of', 'for', 'to', 'and', 'or', 'our', 'my', 'we', 'us', 'with', 'like',
  'from', 'on', 'at', 'is', 'it', 'this', 'that', 'how', 'show', 'me', 'find', 'look', 'up', 'some', 'any', 'ui',
  'screen', 'screens', 'one', 'did', 'do', 'does', 'have', 'has', 'where', 'what', 'which', 'want', 'need', 'make']);

export function stem(word) {
  let w = word.toLowerCase();
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return w;
}

export function words(text) {
  return String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem);
}

function wordSet(...texts) {
  return new Set(texts.flat().flatMap((t) => words(t)));
}

/**
 * Screens matching `query` (any words), narrowed by game, category, tag or own, best first.
 * With no query, every screen that passes the filters, by game and category.
 */
export function search(root, { query = '', game, category, tag, own, limit = 10 } = {}) {
  const lib = openLibrary(root);
  const q = words(query).filter((w) => !STOP.has(w));
  const qText = ` ${String(query).toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  const wantGame = game ? matchGame(lib, game) : null;
  if (game && !wantGame) return { results: [], note: `No game "${game}" in the library. Games: ${[...lib.games.keys()].join(', ') || 'none yet'}.` };
  const wantCategory = category ? (findCategory(category)?.id || slug(category)) : null;
  const wantTag = tag ? String(tag).toLowerCase() : null;

  // A multi-word name for a kind of screen ("talking scene", "level up") said in the query.
  const phraseHits = new Set(CATEGORIES.filter((c) => [c.name, ...c.words].some((p) => p.includes(' ') && qText.includes(` ${p.toLowerCase()} `))).map((c) => c.id));

  const results = [];
  for (const [gameId, { game: g, screens }] of lib.games) {
    if (wantGame && gameId !== wantGame) continue;
    if (own != null && (g.own !== false) !== own) continue;
    const gameWords = wordSet(gameId.replace(/-/g, ' '), g.name || '');
    for (const s of screens) {
      if (wantCategory && s.category !== wantCategory) continue;
      if (wantTag && !(s.tags || []).some((t) => t.toLowerCase() === wantTag)) continue;
      const cat = categoryOf(s.category);
      const fields = [
        [wordSet(cat.id.replace(/-/g, ' '), cat.name, cat.words), 4],
        [wordSet(s.title), 3],
        [wordSet(s.tags || []), 2.5],
        [gameWords, 2],
        [wordSet(cat.groupName), 1],
        [wordSet(s.description), 1, false],
        [wordSet(s.notes), 0.5, false],
      ];
      let score = 0, matched = 0, named = 0;
      for (const w of q) {
        let best = 0, names = false;
        for (const [set, weight, strong = true] of fields) if (set.has(w)) { best = Math.max(best, weight) + (best ? 0.25 : 0); names ||= strong; }
        if (best) { matched++; score += best; if (names) named++; }
      }
      if (phraseHits.has(s.category)) { score += 3; named = q.length + 1; }
      if (q.length && !matched && !phraseHits.has(s.category)) continue;
      if (q.length) score += 3 * (matched / q.length);
      results.push({ score: Math.round(score * 100) / 100, named, ...resolveScreen(lib, gameId, s) });
    }
  }
  const most = Math.max(0, ...results.map((r) => r.named));
  if (q.length) for (let i = results.length - 1; i >= 0; i--) if (results[i].named !== most) results.splice(i, 1);
  for (const r of results) delete r.named;
  if (q.length) results.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  else results.sort((a, b) => a.game.localeCompare(b.game) || a.group.localeCompare(b.group) || a.category.localeCompare(b.category) || a.id.localeCompare(b.id));
  return { results: results.slice(0, limit > 0 ? limit : results.length), total: results.length };
}

function matchGame(lib, text) {
  const s = slug(text);
  if (lib.games.has(s)) return s;
  const t = String(text).toLowerCase();
  for (const [id, { game }] of lib.games) if ((game.name || '').toLowerCase() === t || id.startsWith(s)) return id;
  return null;
}

/** Each game with its details and how many screens of each kind it has. */
export function listGames(root) {
  const lib = openLibrary(root);
  return [...lib.games.values()].map(({ game, screens }) => {
    const { repo, ...shown } = game;
    const categories = {};
    for (const s of screens) categories[s.category] = (categories[s.category] || 0) + 1;
    return { ...shown, own: game.own !== false, ...(repo ? { repo } : {}), screens: screens.length, categories };
  });
}
