import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { encodePng } from '../src/png.js';

/** A fresh library folder, removed when the test ends. */
export function tempLibrary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glitchless-ui-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** A width x height PNG on disk: a gradient, with a see-through corner when `alpha`. */
export function picture(dir, name, width = 1280, height = 720, { alpha = false } = {}) {
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      rgba[i] = (x * 255) / width; rgba[i + 1] = (y * 255) / height; rgba[i + 2] = 90;
      rgba[i + 3] = alpha && x < width / 4 && y < height / 4 ? 0 : 255;
    }
  }
  const file = path.join(dir, name);
  fs.writeFileSync(file, encodePng({ width, height, rgba }));
  return file;
}
