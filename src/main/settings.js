const fs = require('node:fs');
const path = require('node:path');

function createSettings({ dir }) {
  const file = path.join(dir, 'settings.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
  const write = obj => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(obj, null, 2)); };
  return {
    getClientId() { return read().clientId || null; },
    setClientId(id) { write({ ...read(), clientId: String(id).trim() }); },
    getMiniPos() { const p = read().miniPos; return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null; },
    setMiniPos({ x, y }) { write({ ...read(), miniPos: { x, y } }); },
  };
}

module.exports = { createSettings };
