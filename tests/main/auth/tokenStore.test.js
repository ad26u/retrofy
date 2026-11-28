const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { createTokenStore } = require('../../../src/main/auth/tokenStore');
const fakeSafe = { isEncryptionAvailable: () => true, encryptString: s => Buffer.from('ENC' + s), decryptString: b => b.toString().slice(3) };

test('tokenStore round-trips through safeStorage', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-'));
  const s = createTokenStore({ safeStorage: fakeSafe, dir });
  const t = { accessToken: 'a', refreshToken: 'r', expiresAt: 5 };
  s.save(t);
  expect(fs.readFileSync(path.join(dir, 'tokens.bin')).toString().startsWith('ENC')).toBe(true);
  expect(s.load()).toEqual(t);
  s.clear();
  expect(s.load()).toBeNull();
});
test('load() returns null when file missing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-'));
  expect(createTokenStore({ safeStorage: fakeSafe, dir }).load()).toBeNull();
});
