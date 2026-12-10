import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { addScreen } from '../src/index.js';
import { tempLibrary, picture } from './helpers.js';

const BIN = fileURLToPath(new URL('../bin/glitchless-ui.js', import.meta.url));

/** Send JSON-RPC messages to `glitchless-ui mcp` over stdio; resolve with the replies by id. */
function talk(library, messages) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BIN, 'mcp', '--library', library], { stdio: ['pipe', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.on('error', reject);
    child.on('close', () => resolve(Object.fromEntries(out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((m) => [m.id, m]))));
    child.stdin.end(messages.map((m) => JSON.stringify({ jsonrpc: '2.0', ...m })).join('\n') + '\n');
  });
}

test('the MCP server lists its tools and answers a search with the picture', async (t) => {
  const lib = tempLibrary(t);
  addScreen(lib, { file: picture(tempLibrary(t), 'talk.png'), game: 'star-game', title: 'Talking scene', category: 'dialogue', description: 'Two portraits.' });
  const r = await talk(lib, [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    { id: 3, method: 'tools/call', params: { name: 'ui_search', arguments: { query: 'talking scene in star game' } } },
    { id: 4, method: 'tools/call', params: { name: 'ui_get', arguments: { id: 'star-game/nope' } } },
    { id: 5, method: 'no/such' },
  ]);
  assert.equal(r[1].result.serverInfo.name, 'glitchless-ui');
  assert.deepEqual(r[2].result.tools.map((x) => x.name), ['ui_search', 'ui_get', 'ui_games', 'ui_add', 'ui_update']);
  const content = r[3].result.content;
  assert.match(content[0].text, /star-game\/talking-scene/);
  const img = content.find((c) => c.type === 'image');
  assert.equal(img.mimeType, 'image/png');
  assert.equal(Buffer.from(img.data, 'base64').subarray(1, 4).toString(), 'PNG');
  assert.equal(r[4].result.isError, true);
  assert.equal(r[5].error.code, -32601);
});
