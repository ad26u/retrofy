const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { createSettings } = require('../../src/main/settings');
test('client id persists', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'st-'));
  expect(createSettings({ dir }).getClientId()).toBeNull();
  createSettings({ dir }).setClientId('  abc  ');
  expect(createSettings({ dir }).getClientId()).toBe('abc');
});

test('mini player position persists and keeps the client id', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'st-'));
  const s = createSettings({ dir });
  s.setClientId('abc');
  expect(s.getMiniPos()).toBeNull();
  s.setMiniPos({ x: 10, y: 20 });
  expect(createSettings({ dir }).getMiniPos()).toEqual({ x: 10, y: 20 });
  expect(createSettings({ dir }).getClientId()).toBe('abc');
});
