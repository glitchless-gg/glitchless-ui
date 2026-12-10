#!/usr/bin/env node
// glitchless-ui: a library of your games' screens, for you and your coding agent. `glitchless-ui help`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  libraryPath, setGame, addScreen, updateScreen, removeScreen, getScreen, importFolder, search, listGames,
  GROUPS, describe, runMcp, serve, exportSite, UI_PORT, Problem,
} from '../src/index.js';

const PKG = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8'));

const HELP = `glitchless-ui ${PKG.version}: a library of your games' screens, for you and your coding agent.

  glitchless-ui search <words> [--game G] [--category C] [--tag T] [--limit N] [--json]
  glitchless-ui show <game>/<screen> [--json]
  glitchless-ui add <picture> --game G --title T --category C --description D
                    [--notes N] [--tags a,b] [--code path[:what]]... [--id I] [--replace]
  glitchless-ui update <game>/<screen> [--title] [--category] [--description] [--notes] [--tags] [--code]...
  glitchless-ui remove <game>/<screen>          (its files go to the library's .trash)
  glitchless-ui game <id> [--name] [--description] [--own | --reference] [--repo DIR]
                    [--genre a,b] [--style a,b] [--platforms a,b] [--input a,b] [--engine] [--resolution] [--url] [--year]
                    [--cover PIC] [--hero PIC] [--logo PIC]   its art for the home page: a 16:9 card with its
                    name, a wide picture with no words, and its name on a clear background
  glitchless-ui import <folder> --map <map.json> [--game G] [--commit SHA]
  glitchless-ui games [--json]                  the games, and how many screens of each kind
  glitchless-ui categories [--json]             the kinds of screen
  glitchless-ui serve [--port ${UI_PORT}]               browse it at http://localhost:${UI_PORT}
  glitchless-ui export <dir> [--all]            a static site of your own games (--all: references too)
  glitchless-ui mcp                             an MCP server over stdio (ui_search, ui_get, ui_games, ui_add, ui_update)
  glitchless-ui where                           the library's folder

The library is $GLITCHLESS_UI_LIBRARY, or ~/.glitchless-ui; --library DIR uses another.
`;

const REPEAT = new Set(['code']);
const FLAGS = new Set(['json', 'replace', 'own', 'reference', 'all', 'full', 'help', 'version']);

function parse(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { args._.push(a); continue; }
    const eq = a.indexOf('=');
    const key = (eq > 0 ? a.slice(2, eq) : a.slice(2));
    if (FLAGS.has(key) && eq < 0) { args[key] = true; continue; }
    const value = eq > 0 ? a.slice(eq + 1) : argv[++i];
    if (value === undefined) throw new Problem(`--${key} needs a value.`);
    if (REPEAT.has(key)) (args[key] ||= []).push(value); else args[key] = value;
  }
  return args;
}

const out = (v) => process.stdout.write(typeof v === 'string' ? v + '\n' : JSON.stringify(v, null, 2) + '\n');

async function main() {
  const args = parse(process.argv.slice(2));
  const [cmd, ...rest] = args._;
  const library = libraryPath(args.library);
  if (args.version || cmd === 'version') return out(PKG.version);
  if (!cmd || args.help || cmd === 'help' || cmd === 'guide') return out(HELP);

  switch (cmd) {
    case 'where': return out(library);
    case 'search': {
      const r = search(library, { query: rest.join(' '), game: args.game, category: args.category, tag: args.tag, limit: Number(args.limit || 10) });
      if (args.json) return out(r);
      if (!r.results.length) return out(r.note || 'No screens match.');
      out(`${r.total} match${r.total === 1 ? '' : 'es'}${r.total > r.results.length ? `, the best ${r.results.length}` : ''}:\n`);
      for (const s of r.results) out(`${describe(s, { score: s.score })}\n`);
      return;
    }
    case 'show': {
      if (!rest[0]) throw new Problem('Which screen? glitchless-ui show <game>/<screen>');
      const s = getScreen(library, rest[0]);
      return out(args.json ? s : describe(s));
    }
    case 'add': {
      if (!rest[0]) throw new Problem('Which picture? glitchless-ui add <picture> --game G --title T --category C --description D');
      const s = addScreen(library, {
        file: path.resolve(rest[0]), game: args.game, title: args.title, category: args.category, description: args.description,
        notes: args.notes, tags: args.tags, code: args.code, id: args.id, replace: args.replace,
        source: { file: path.basename(rest[0]), ...(args.how ? { how: args.how } : {}), ...(args.commit ? { commit: args.commit } : {}) },
        gameFields: { name: args.name, own: args.reference ? false : undefined },
      });
      if (!s.description) process.stderr.write('Saved without a description: add one with `glitchless-ui update ' + s.id + ' --description "..."` so people and agents know what the screen does.\n');
      return out(args.json ? s : `Saved ${s.id}\n\n${describe(s)}`);
    }
    case 'update': {
      if (!rest[0]) throw new Problem('Which screen? glitchless-ui update <game>/<screen> --description "..."');
      const s = updateScreen(library, rest[0], args);
      return out(args.json ? s : `Updated ${s.id}\n\n${describe(s)}`);
    }
    case 'remove': {
      if (!rest[0]) throw new Problem('Which screen? glitchless-ui remove <game>/<screen>');
      const r = removeScreen(library, rest[0]);
      return out(args.json ? r : `Removed ${r.removed}; its files are in ${r.trash}`);
    }
    case 'game': {
      if (!rest[0]) throw new Problem('Which game? glitchless-ui game <id> --name "..."');
      const own = args.reference ? false : args.own ? true : undefined;
      for (const kind of ['cover', 'hero', 'logo']) if (args[kind]) args[kind] = path.resolve(args[kind]);
      const g = setGame(library, rest[0], { ...args, own });
      return out(args.json ? g : `${g.id}: ${g.name}${g.own === false ? ' (reference)' : ''}`);
    }
    case 'games': {
      const games = listGames(library);
      if (args.json) return out(games);
      if (!games.length) return out(`No games yet in ${library}. Add a screen with glitchless-ui add.`);
      for (const g of games) out(`${g.id}: ${g.name}${g.own ? '' : ' (reference)'}, ${g.screens} screens${Object.keys(g.categories).length ? ` (${Object.entries(g.categories).map(([c, n]) => `${c} ${n}`).join(', ')})` : ''}`);
      return;
    }
    case 'categories': {
      if (args.json) return out(GROUPS);
      for (const g of GROUPS) out(`${g.name}\n${g.categories.map((c) => `  ${c.id.padEnd(16)} ${c.name}`).join('\n')}`);
      return;
    }
    case 'import': {
      if (!rest[0] || !args.map) throw new Problem('glitchless-ui import <folder> --map <map.json> [--game G]');
      const map = JSON.parse(fs.readFileSync(args.map, 'utf8'));
      if (map.game?.repo && !path.isAbsolute(map.game.repo)) map.game.repo = path.resolve(path.dirname(path.resolve(args.map)), map.game.repo);
      if (args.commit) map.source = { ...(map.source || {}), commit: args.commit };
      for (const kind of ['cover', 'hero', 'logo']) if (map.game?.[kind] && !path.isAbsolute(map.game[kind])) map.game[kind] = path.resolve(path.dirname(path.resolve(args.map)), map.game[kind]);
      const r = importFolder(library, path.resolve(rest[0]), map, args.game);
      if (args.json) return out(r);
      out(`${r.game}: ${r.added.length} screens added or updated.`);
      for (const s of r.added) out(`  ${s.id}  ${s.title}`);
      if (r.skipped.length) out(`Not in the map, left out: ${r.skipped.join(', ')}`);
      if (r.missing.length) out(`In the map but not in the folder: ${r.missing.join(', ')}`);
      return;
    }
    case 'serve': {
      const port = Number(args.port || UI_PORT);
      await serve({ library, port });
      out(`The UI library (${library}) is at http://localhost:${port}  (Ctrl-C stops it)`);
      return new Promise(() => {});
    }
    case 'export': {
      if (!rest[0]) throw new Problem('Where? glitchless-ui export <dir> [--all]');
      const r = exportSite(library, path.resolve(rest[0]), { all: args.all });
      out(args.json ? r : `Wrote ${r.screens} screens of ${r.games} games (${r.pictures} pictures) to ${r.dir}${r.leftOut.length ? `\nLeft out (not your own; --all adds them): ${r.leftOut.join(', ')}` : ''}`);
      return;
    }
    case 'mcp': return runMcp({ library, version: PKG.version });
    default: throw new Problem(`No command "${cmd}". glitchless-ui help lists them.`);
  }
}

main().catch((e) => {
  process.stderr.write((e instanceof Problem ? e.message : e.stack || String(e)) + '\n');
  process.exit(1);
});
