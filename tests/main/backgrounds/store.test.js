const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { createBackgroundStore, UnsupportedBackgroundError } = require('../../../src/main/backgrounds/store');

function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'bg-')); }
function srcFile(name) { const d = tmp(); const p = path.join(d, name); fs.writeFileSync(p, 'x'); return p; }

test('set/get round-trip for png and mp4', () => {
  const dir = tmp(); const s = createBackgroundStore({ dir });
  const a = s.set('pl1', srcFile('a.PNG'));
  expect(a.type).toBe('image');
  expect(fs.existsSync(a.file)).toBe(true);
  expect(path.dirname(a.file)).toBe(dir);
  expect(s.get('pl1')).toEqual(a);
  expect(s.set('al1', srcFile('b.mp4')).type).toBe('video');
  expect(createBackgroundStore({ dir }).get('al1').type).toBe('video');
});
test('unsupported extension throws', () => {
  expect(() => createBackgroundStore({ dir: tmp() }).set('p', srcFile('x.txt'))).toThrow(UnsupportedBackgroundError);
});
test('replacing deletes the old file', () => {
  const s = createBackgroundStore({ dir: tmp() });
  const first = s.set('p', srcFile('a.jpg'));
  s.set('p', srcFile('b.webp'));
  expect(fs.existsSync(first.file)).toBe(false);
});
test('get returns null after the file is removed externally', () => {
  const s = createBackgroundStore({ dir: tmp() });
  fs.rmSync(s.set('p', srcFile('a.gif')).file);
  expect(s.get('p')).toBeNull();
});
test('remove deletes mapping and file', () => {
  const s = createBackgroundStore({ dir: tmp() });
  const b = s.set('liked', srcFile('a.jpeg'));
  s.remove('liked');
  expect(s.get('liked')).toBeNull();
  expect(fs.existsSync(b.file)).toBe(false);
});
test('search ids are rejected', () => {
  expect(() => createBackgroundStore({ dir: tmp() }).set('search:abc', srcFile('a.png'))).toThrow();
});
