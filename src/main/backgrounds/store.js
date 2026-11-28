const fs = require('node:fs');
const path = require('node:path');

const TYPES = { jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image', mp4: 'video', webm: 'video' };
const EXTENSIONS = Object.keys(TYPES);

class UnsupportedBackgroundError extends Error {}

function createBackgroundStore({ dir }) {
  const mapFile = path.join(dir, 'backgrounds.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(mapFile, 'utf8')); } catch { return {}; } };
  const write = m => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(mapFile, JSON.stringify(m, null, 2)); };
  const sanitize = id => id.replace(/[^A-Za-z0-9_-]/g, '_');

  return {
    set(sourceId, filePath) {
      if (sourceId.startsWith('search:')) throw new UnsupportedBackgroundError('Search has no custom background');
      const ext = path.extname(filePath).slice(1).toLowerCase();
      const type = TYPES[ext];
      if (!type) throw new UnsupportedBackgroundError(`Unsupported file type .${ext}`);
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `${sanitize(sourceId)}-${Date.now()}.${ext}`);
      fs.copyFileSync(filePath, file);
      const map = read();
      if (map[sourceId] && map[sourceId].file !== file) fs.rmSync(map[sourceId].file, { force: true });
      map[sourceId] = { type, file };
      write(map);
      return map[sourceId];
    },
    get(sourceId) {
      const entry = read()[sourceId];
      return entry && fs.existsSync(entry.file) ? entry : null;
    },
    remove(sourceId) {
      const map = read();
      if (!map[sourceId]) return;
      fs.rmSync(map[sourceId].file, { force: true });
      delete map[sourceId];
      write(map);
    },
  };
}

module.exports = { createBackgroundStore, UnsupportedBackgroundError, EXTENSIONS };
