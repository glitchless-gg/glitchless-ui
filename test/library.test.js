import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { addScreen, updateScreen, removeScreen, getScreen, setGame, importFolder, search, listGames, exportSite, slug, Problem } from '../src/index.js';
import { tempLibrary, picture } from './helpers.js';

function seed(t) {
  const lib = tempLibrary(t);
  const shots = tempLibrary(t);
  setGame(lib, 'star-game', { name: 'Star Game', genre: 'tactics RPG,deckbuilder', repo: '/work/star-game' });
  addScreen(lib, {
    file: picture(shots, 'talk.png'), game: 'star-game', title: 'Talking scene: two portraits', category: 'dialogue',
    description: 'Two portraits face each other above a text box.', notes: 'The listener is greyed.',
    tags: 'portraits,nameplate', code: ['src/ui/Dialogue.gd:the panel'],
  });
  addScreen(lib, { file: picture(shots, 'shop.png'), game: 'star-game', title: 'Shop: buy and sell', category: 'shop', description: 'Items on the left, compare on the right.' });
  addScreen(lib, { file: picture(shots, 'ref.png'), game: 'other-studio', gameFields: { own: false, name: 'Other Studio Game' }, title: 'Level up', category: 'level-up', description: 'Stats rise one by one.' });
  return { lib, shots };
}

test('add keeps the picture, a preview and the words', (t) => {
  const { lib } = seed(t);
  const s = getScreen(lib, 'star-game/talking-scene-two-portraits');
  assert.equal(s.gameName, 'Star Game');
  assert.equal(s.categoryName, 'Dialogue');
  assert.deepEqual(s.tags, ['portraits', 'nameplate']);
  assert.deepEqual(s.code, [{ path: 'src/ui/Dialogue.gd', what: 'the panel', file: path.join('/work/star-game', 'src/ui/Dialogue.gd') }]);
  assert.ok(fs.existsSync(s.image) && fs.existsSync(s.preview));
  assert.deepEqual([s.width, s.height], [1280, 720]);
});

test('add refuses a duplicate, a missing title and a file that is not a picture', (t) => {
  const { lib, shots } = seed(t);
  const file = picture(shots, 'again.png');
  assert.throws(() => addScreen(lib, { file, game: 'star-game', title: 'Talking scene: two portraits', category: 'dialogue' }), Problem);
  assert.throws(() => addScreen(lib, { file, game: 'star-game', category: 'dialogue' }), /title/);
  fs.writeFileSync(path.join(shots, 'x.png'), 'text');
  assert.throws(() => addScreen(lib, { file: path.join(shots, 'x.png'), game: 'star-game', title: 'X', category: 'hud' }), /not a PNG/);
  const replaced = addScreen(lib, { file, game: 'star-game', title: 'Talking scene: two portraits', category: 'dialogue', replace: true });
  assert.equal(replaced.description, 'Two portraits face each other above a text box.', 'replacing the picture keeps the words');
});

test('search finds a talking scene by plain words, with the game named', (t) => {
  const { lib } = seed(t);
  for (const query of ['talking scene in star game', 'a conversation', 'dialogue', 'visual novel text box']) {
    const { results } = search(lib, { query });
    assert.equal(results[0]?.id, 'star-game/talking-scene-two-portraits', query);
  }
  assert.equal(search(lib, { query: 'shop' }).results[0].id, 'star-game/shop-buy-and-sell');
  assert.equal(search(lib, { query: 'talking', game: 'other-studio' }).results.length, 0);
  assert.equal(search(lib, { query: 'nothing like this zzz' }).results.length, 0);
});

test('an id made from a long title ends on a whole word', () => {
  assert.equal(slug('Title screen: centred logo over painted night key art, Press any button'), 'title-screen-centred-logo-over-painted-night-key-art-press');
  assert.equal(slug('Shop: buy and sell'), 'shop-buy-and-sell');
  assert.equal(slug('x'.repeat(80)).length, 60);
});

test('search lists only screens a word names, unless only descriptions match', (t) => {
  const { lib, shots } = seed(t);
  addScreen(lib, { file: picture(shots, 'map.png'), game: 'star-game', title: 'World map: roads between towns', category: 'world-map', description: 'A town with a shop shows a coin.' });
  assert.deepEqual(search(lib, { query: 'shop' }).results.map((r) => r.id), ['star-game/shop-buy-and-sell'], 'a passing mention of a shop is not a shop');
  assert.deepEqual(search(lib, { query: 'coin' }).results.map((r) => r.id), ['star-game/world-map-roads-between-towns'], 'a word only a description has still finds it');
});

test('update changes words, remove moves the files to the trash', (t) => {
  const { lib } = seed(t);
  const s = updateScreen(lib, 'star-game/shop-buy-and-sell', { notes: 'Compare is always visible.', tags: 'compare' });
  assert.equal(s.notes, 'Compare is always visible.');
  assert.deepEqual(s.tags, ['compare']);
  const r = removeScreen(lib, 'star-game/shop-buy-and-sell');
  assert.ok(fs.existsSync(path.join(r.trash, 'entry.json')));
  assert.throws(() => getScreen(lib, 'star-game/shop-buy-and-sell'), Problem);
  assert.equal(listGames(lib).find((g) => g.id === 'star-game').screens, 1);
});

test('import adds the mapped captures, skips the rest and replaces on a second run', (t) => {
  const lib = tempLibrary(t);
  const shots = tempLibrary(t);
  picture(shots, 'a_talk.png'); picture(shots, 'b_secret.png');
  const map = { game: { id: 'g', name: 'G', repo: '/work/g' }, source: { commit: 'abc123' }, screens: { a_talk: { title: 'Talk', category: 'dialogue', description: 'A talk.' }, c_gone: { title: 'Gone', category: 'hud' } } };
  const r = importFolder(lib, shots, map);
  assert.deepEqual(r.added.map((s) => s.id), ['g/talk']);
  assert.deepEqual(r.skipped, ['b_secret.png']);
  assert.deepEqual(r.missing, ['c_gone']);
  assert.equal(getScreen(lib, 'g/talk').source.commit, 'abc123');
  assert.equal(importFolder(lib, shots, map).added.length, 1);
  assert.equal(listGames(lib)[0].screens, 1);
});

test('export holds only the user\'s own games unless asked, and no local paths', (t) => {
  const { lib } = seed(t);
  const out = tempLibrary(t);
  const r = exportSite(lib, out);
  assert.deepEqual(r.leftOut, ['other-studio']);
  const data = JSON.parse(fs.readFileSync(path.join(out, 'library.json'), 'utf8'));
  assert.deepEqual(data.games.map((g) => g.id), ['star-game']);
  assert.ok(!JSON.stringify(data).includes('/work/star-game'), 'the repo path stays home');
  assert.ok(!JSON.stringify(data).includes(lib), 'the library path stays home');
  for (const s of data.screens) assert.ok(fs.existsSync(path.join(out, s.image)));
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
  assert.equal(exportSite(lib, tempLibrary(t), { all: true }).games, 2);
});

test('a game keeps its cover, hero and logo, and export carries them', (t) => {
  const { lib, shots } = seed(t);
  setGame(lib, 'star-game', { cover: picture(shots, 'cover.png', 640, 360), hero: picture(shots, 'hero.png', 1600, 500) });
  const g = setGame(lib, 'star-game', { logo: picture(shots, 'logo.png', 400, 160, { alpha: true }) });
  assert.deepEqual(g.art, { cover: 'art/cover.png', hero: 'art/hero.png', logo: 'art/logo.png' });
  assert.throws(() => setGame(lib, 'star-game', { cover: path.join(shots, 'missing.png') }), Problem);
  const out = tempLibrary(t);
  exportSite(lib, out);
  const data = JSON.parse(fs.readFileSync(path.join(out, 'library.json'), 'utf8'));
  const art = data.games.find((x) => x.id === 'star-game').art;
  assert.equal(art.hero, 'pic/star-game/art/hero.png');
  for (const rel of Object.values(art)) assert.ok(fs.existsSync(path.join(out, rel)), rel);
});
