const { app, BrowserWindow, ipcMain, shell, safeStorage, dialog, screen } = require('electron');
const path = require('node:path');
const os = require('node:os');
const { createSettings } = require('./settings');
const { createTokenStore } = require('./auth/tokenStore');
const { startLogin, refresh } = require('./auth/oauth');
const { createClient } = require('./spotify/client');
const api = require('./spotify/api');
const { ensureDevice, launchSpotify, localComputerNames } = require('./spotify/device');
const { createBackgroundStore, EXTENSIONS } = require('./backgrounds/store');
const { buildHandlers } = require('./handlers');
const { guardWebContents } = require('./guard');
const { fetchLyrics } = require('./lyrics/lrclib');
const { chooseUserDataDir } = require('./paths');
const { createWindowManager } = require('./windows');

app.setName('Retrofy');
app.setPath('userData', chooseUserDataDir({ appData: app.getPath('appData') }));

let wm;

function setup() {
  const dir = app.getPath('userData');
  const settings = createSettings({ dir });
  wm = createWindowManager({
    BrowserWindow, screen, settings,
    preload: path.join(__dirname, 'preload.js'),
    rendererDir: path.join(__dirname, '../renderer'),
    guard: wc => guardWebContents(wc),
    onConsole: (e, level, message) => {
      const msg = typeof e?.message === 'string' ? e.message : message;
      console.log(`[renderer:${e?.level ?? level}] ${msg}`);
    },
  });
  const tokenStore = createTokenStore({ safeStorage, dir });
  const client = createClient({
    getTokens: () => tokenStore.load(),
    setTokens: t => tokenStore.save(t),
    refreshFn: rt => refresh({ clientId: settings.getClientId(), refreshToken: rt }),
  });
  const computerNames = localComputerNames({ hostname: os.hostname() });
  const handlers = buildHandlers({
    settings, tokenStore, api, client,
    ensureDevice: () => ensureDevice({
      getDevices: () => api.getDevices(client),
      hostname: computerNames,
      launch: () => launchSpotify({ openExternal: u => shell.openExternal(u) }),
      sleep: ms => new Promise(r => setTimeout(r, ms)),
    }),
    bgStore: createBackgroundStore({ dir: path.join(dir, 'backgrounds') }),
    fetchLyrics: t => fetchLyrics(t),
    windows: { showMini: () => wm.showMini(), showMain: () => wm.showMain() },
    login: clientId => startLogin({ clientId, openExternal: u => shell.openExternal(u) }),
    pickFile: async () => {
      const r = await dialog.showOpenDialog(wm.main(), {
        title: 'Choose a background', properties: ['openFile'],
        filters: [{ name: 'Images and videos', extensions: EXTENSIONS }],
      });
      return r.canceled ? null : r.filePaths[0];
    },
  });
  for (const [channel, fn] of Object.entries(handlers)) ipcMain.handle(channel, (_e, ...args) => fn(...args));
}

app.whenReady().then(() => { setup(); wm.createMain(); });
app.on('activate', () => wm.showMain()); // Dock icon click brings the big window back
app.on('window-all-closed', () => app.quit());
