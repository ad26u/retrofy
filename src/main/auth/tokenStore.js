const fs = require('node:fs');
const path = require('node:path');

function createTokenStore({ safeStorage, dir }) {
  const file = path.join(dir, 'tokens.bin');
  return {
    save(tokens) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, safeStorage.encryptString(JSON.stringify(tokens)));
    },
    load() {
      if (!fs.existsSync(file)) return null;
      try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(file))); } catch { return null; }
    },
    clear() { fs.rmSync(file, { force: true }); },
  };
}

module.exports = { createTokenStore };
