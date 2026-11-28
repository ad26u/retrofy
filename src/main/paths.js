const path = require('node:path');
const fs = require('node:fs');

// The app was called "Aero Player" (folder "aero-player"). Keep using that folder if it exists,
// so login, settings, backgrounds and history carry over to Retrofy.
function chooseUserDataDir({ appData, exists = p => fs.existsSync(p) }) {
  const legacy = path.join(appData, 'aero-player');
  return exists(legacy) ? legacy : path.join(appData, 'Retrofy');
}

module.exports = { chooseUserDataDir };
