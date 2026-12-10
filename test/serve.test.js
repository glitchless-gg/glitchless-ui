import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { serve, addScreen } from '../src/index.js';
import { tempLibrary, picture } from './helpers.js';

function get(port, path, host = 'localhost') {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path, headers: { host: `${host}:${port}` } }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], body: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

test('serve answers this computer only, and serves the page, the data and the pictures', async (t) => {
  const lib = tempLibrary(t);
  addScreen(lib, { file: picture(tempLibrary(t), 'talk.png'), game: 'g', title: 'Talk', category: 'dialogue' });
  const server = await serve({ library: lib, port: 0 });
  t.after(() => server.close());
  const { port } = server.address();
  assert.equal((await get(port, '/')).status, 200);
  const data = JSON.parse((await get(port, '/library.json')).body);
  assert.equal(data.screens[0].id, 'g/talk');
  const pic = await get(port, '/' + data.screens[0].preview);
  assert.equal(pic.type, 'image/png');
  assert.equal((await get(port, '/', 'evil.example')).status, 403);
  assert.equal((await get(port, '/pic/../../etc/passwd')).status, 404);
  assert.equal((await get(port, '/%2e%2e/package.json')).status, 404);
});
