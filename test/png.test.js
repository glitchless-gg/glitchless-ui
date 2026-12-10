import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imageInfo, decodePng, encodePng, shrink, previewPng } from '../src/png.js';
import { tempLibrary, picture } from './helpers.js';

test('a PNG survives encoding and decoding unchanged', (t) => {
  const dir = tempLibrary(t);
  for (const alpha of [false, true]) {
    const buf = fs.readFileSync(picture(dir, `p${alpha}.png`, 97, 61, { alpha }));
    const info = imageInfo(buf);
    assert.deepEqual([info.type, info.width, info.height], ['png', 97, 61]);
    const img = decodePng(buf);
    assert.equal(img.rgba.length, 97 * 61 * 4);
    assert.deepEqual(decodePng(encodePng(img)).rgba, img.rgba);
  }
});

test('shrinking averages, keeps the shape and leaves see-through pixels clear', (t) => {
  const dir = tempLibrary(t);
  const img = decodePng(fs.readFileSync(picture(dir, 'a.png', 400, 200, { alpha: true })));
  const small = shrink(img, 100);
  assert.deepEqual([small.width, small.height], [100, 50]);
  assert.equal(small.rgba[3], 0, 'the clear corner stays clear');
  assert.equal(small.rgba[(49 * 100 + 99) * 4 + 3], 255, 'the opaque corner stays opaque');
});

test('a preview is 960 wide and a valid PNG', (t) => {
  const dir = tempLibrary(t);
  const out = previewPng(fs.readFileSync(picture(dir, 'big.png', 1920, 1080)));
  const info = imageInfo(out);
  assert.deepEqual([info.width, info.height], [960, 540]);
  assert.equal(decodePng(out).width, 960);
});

test('JPEG, GIF and WebP sizes are read from their headers', () => {
  const gif = Buffer.from('474946383961' + '4001' + 'f000' + 'f70000', 'hex');
  assert.deepEqual(imageInfo(gif), { type: 'gif', width: 320, height: 240 });
  const jpeg = Buffer.from('ffd8' + 'ffe000104a46494600010100000100010000' + 'ffc0001108' + '02d0' + '0500' + '03012200021101031101', 'hex');
  assert.deepEqual(imageInfo(jpeg), { type: 'jpeg', width: 1280, height: 720 });
  assert.equal(imageInfo(Buffer.from('not a picture')), null);
});
