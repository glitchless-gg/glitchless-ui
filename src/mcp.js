// `glitchless-ui mcp`: the library as an MCP server over stdio (JSON-RPC 2.0, one message per line), so an
// agent in any project can search it and see the pictures in its chat. No SDK: the five methods an MCP
// tool server needs are small enough to answer here, which keeps the package free of dependencies.

import fs from 'node:fs';
import readline from 'node:readline';
import { addScreen, getScreen, libraryPath, updateScreen, Problem } from './library.js';
import { search, listGames } from './search.js';
import { GROUPS } from './categories.js';

const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };

const TOOLS = [
  {
    name: 'ui_search',
    description: 'Search the UI library: screenshots of the screens of the user\'s games (and other games kept for reference), each with a description of how it works, design notes, tags and the code files that draw it. Use before designing or changing a screen, to see how one of the user\'s games did it ("the talking scene in <game>", "level up", "shop"). Returns the best matches and shows the top pictures.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Plain words: the kind of screen and anything about it, e.g. "talking scene", "card hand", "results with mvp".' },
        game: { type: 'string', description: 'Only this game (its id or name).' },
        category: { type: 'string', description: 'Only this kind of screen: an id from ui_games, e.g. dialogue, forecast, shop.' },
        tag: { type: 'string', description: 'Only screens with this tag.' },
        limit: { type: 'integer', description: 'How many results (default 5).', minimum: 1, maximum: 50 },
        images: { type: 'integer', description: 'How many of the top results to show as pictures (default 1, at most 4).', minimum: 0, maximum: 4 },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'ui_get',
    description: 'One screen of the UI library by id (<game>/<screen>, from ui_search): its picture, description, notes, tags and the code files that draw it, with their paths on this computer when the game\'s repo is known.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'The screen id, e.g. my-tactics/talking-scene-two-portraits.' },
        full: { type: 'boolean', description: 'The original full-size picture instead of the 960 px preview.' },
      },
      required: ['id'],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'ui_games',
    description: 'The games in the UI library (whose they are, genre, style, platforms, how many screens of each kind) and the kinds of screen (category ids) the library uses.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'ui_add',
    description: 'Save a picture to the UI library as a screen of a game, with what it is. Describe only what the picture and the code show; never invent. For another studio\'s game, set own to false: it is kept for reference and never exported.',
    inputSchema: {
      type: 'object',
      properties: {
        image: { type: 'string', description: 'Absolute path of the PNG, JPEG, GIF or WebP on this computer.' },
        game: { type: 'string', description: 'Game id (letters, digits, dashes), e.g. my-tactics. A new id makes the game.' },
        game_name: { type: 'string', description: 'The game\'s name, when the game is new.' },
        own: { type: 'boolean', description: 'False for another studio\'s game kept for reference (only used when the game is new).' },
        title: { type: 'string', description: 'What the screen is, in a few words: "Talking scene: two portraits".' },
        category: { type: 'string', description: 'The kind of screen: an id from ui_games, e.g. dialogue.' },
        description: { type: 'string', description: 'What is on the screen and how it works: layout, what each part shows, the controls.' },
        notes: { type: 'string', description: 'What is worth copying, and why it is this way (decisions, lessons).' },
        tags: { type: 'array', items: { type: 'string' } },
        code: { type: 'array', items: { type: 'object', properties: { path: { type: 'string' }, what: { type: 'string' } }, required: ['path'] }, description: 'Files that draw the screen, relative to the game\'s repo.' },
        id: { type: 'string', description: 'The screen\'s id within the game (default: from the title).' },
        replace: { type: 'boolean', description: 'Replace a screen with the same id.' },
      },
      required: ['image', 'game', 'title', 'category'],
    },
  },
  {
    name: 'ui_update',
    description: 'Change a UI library screen\'s words (title, category, description, notes, tags, code) without a new picture.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' }, title: { type: 'string' }, category: { type: 'string' }, description: { type: 'string' },
        notes: { type: 'string' }, tags: { type: 'array', items: { type: 'string' } },
        code: { type: 'array', items: { type: 'object', properties: { path: { type: 'string' }, what: { type: 'string' } }, required: ['path'] } },
      },
      required: ['id'],
    },
  },
];

/** A screen as text an agent can act on. */
export function describe(s, { score } = {}) {
  const lines = [`## ${s.title}  (${s.id})`];
  lines.push(`${s.gameName}${s.own ? '' : ' (reference: another studio\'s game)'} · ${s.categoryName} · ${s.width}x${s.height}${score != null ? ` · match ${score}` : ''}`);
  if (s.description) lines.push(`What it is: ${s.description}`);
  if (s.notes) lines.push(`Notes: ${s.notes}`);
  if (s.tags.length) lines.push(`Tags: ${s.tags.join(', ')}`);
  if (s.code.length) lines.push('Code:', ...s.code.map((c) => `- ${c.file || c.path}${c.what ? `: ${c.what}` : ''}`));
  lines.push(`Picture: ${s.image}${s.preview ? `\nPreview: ${s.preview}` : ''}`);
  return lines.join('\n');
}

function picture(s, full) {
  const file = !full && s.preview ? s.preview : s.image;
  const ext = file.slice(file.lastIndexOf('.')).toLowerCase();
  const size = fs.statSync(file).size;
  if (size > MAX_IMAGE_BYTES) return { type: 'text', text: `(${file} is ${(size / 1048576).toFixed(1)} MB, too big to show here; read the preview or open the file.)` };
  return { type: 'image', data: fs.readFileSync(file).toString('base64'), mimeType: MIME[ext] || 'image/png' };
}

export function callTool(library, name, a = {}) {
  if (name === 'ui_search') {
    const { results, total, note } = search(library, { query: a.query || '', game: a.game, category: a.category, tag: a.tag, limit: a.limit || 5 });
    if (!results.length) return [{ type: 'text', text: note || `No screens match "${a.query || ''}". ui_games lists what the library holds.` }];
    const shown = Math.min(a.images ?? 1, 4, results.length);
    const content = [{ type: 'text', text: `${total} screen${total === 1 ? '' : 's'} match; the best ${results.length}${shown ? `, the top ${shown} shown below` : ''}:\n\n${results.map((r) => describe(r, { score: r.score })).join('\n\n')}` }];
    for (const r of results.slice(0, shown)) content.push({ type: 'text', text: r.id }, picture(r, false));
    return content;
  }
  if (name === 'ui_get') {
    const s = getScreen(library, a.id);
    return [{ type: 'text', text: describe(s) }, picture(s, Boolean(a.full))];
  }
  if (name === 'ui_games') {
    const games = listGames(library);
    const text = [
      `Library: ${libraryPath(library)}`,
      '',
      games.length ? games.map((g) => `- ${g.id}: ${g.name}${g.own ? '' : ' (reference)'}, ${g.screens} screens${g.genre?.length ? `; ${g.genre.join(', ')}` : ''}${Object.keys(g.categories).length ? `\n  ${Object.entries(g.categories).map(([c, n]) => `${c} ${n}`).join(', ')}` : ''}`).join('\n') : 'No games yet.',
      '',
      'Kinds of screen (category ids):',
      ...GROUPS.map((g) => `- ${g.name}: ${g.categories.map((c) => c.id).join(', ')}`),
    ].join('\n');
    return [{ type: 'text', text }];
  }
  if (name === 'ui_add') {
    const s = addScreen(library, {
      file: a.image, game: a.game, title: a.title, category: a.category, description: a.description, notes: a.notes,
      tags: a.tags, code: a.code, id: a.id, replace: a.replace, source: { file: String(a.image || '').split(/[\\/]/).pop(), how: 'added by an agent' },
      gameFields: { name: a.game_name, own: a.own },
    });
    return [{ type: 'text', text: `Saved ${s.id}.\n\n${describe(s)}` }];
  }
  if (name === 'ui_update') {
    const s = updateScreen(library, a.id, a);
    return [{ type: 'text', text: `Updated ${s.id}.\n\n${describe(s)}` }];
  }
  throw new Problem(`No tool ${name}.`);
}

export function runMcp({ library, version }) {
  const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  const handle = (msg) => {
    const { id, method, params = {} } = msg;
    const reply = (result) => id != null && send({ jsonrpc: '2.0', id, result });
    const fail = (code, message) => id != null && send({ jsonrpc: '2.0', id, error: { code, message } });
    if (method === 'initialize') {
      const asked = params.protocolVersion;
      return reply({
        protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'glitchless-ui', version },
        instructions: 'A library of game UI screenshots with descriptions, notes and the code that draws each screen. Search it (ui_search) before designing a screen to see how the user\'s games did it; save new screens with ui_add.',
      });
    }
    if (method?.startsWith('notifications/')) return;
    if (method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: TOOLS });
    if (method === 'resources/list') return reply({ resources: [] });
    if (method === 'prompts/list') return reply({ prompts: [] });
    if (method === 'tools/call') {
      try {
        return reply({ content: callTool(library, params.name, params.arguments || {}) });
      } catch (e) {
        return reply({ content: [{ type: 'text', text: e instanceof Problem ? e.message : `Failed: ${e.message}` }], isError: true });
      }
    }
    return fail(-32601, `Method not found: ${method}`);
  };
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
    for (const m of Array.isArray(msg) ? msg : [msg]) handle(m);
  });
  return new Promise((resolve) => rl.on('close', resolve));
}
