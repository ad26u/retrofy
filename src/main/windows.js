const path = require('node:path');

const MINI = { width: 360, height: 112 };
const MARGIN = 24;

function createWindowManager({ BrowserWindow, screen, settings, preload, rendererDir, guard = () => {}, onConsole = null }) {
  let main = null;
  let mini = null;
  const webPreferences = { preload, contextIsolation: true, nodeIntegration: false };
  const alive = w => w && !w.isDestroyed();

  function createMain() {
    main = new BrowserWindow({
      width: 1280, height: 800, minWidth: 1024, minHeight: 680,
      title: 'Retrofy', backgroundColor: '#5ec8f5', webPreferences,
    });
    main.setMenuBarVisibility(false);
    guard(main.webContents);
    if (onConsole) main.webContents.on('console-message', onConsole);
    main.loadFile(path.join(rendererDir, 'index.html'));
    return main;
  }

  function defaultMiniPos() {
    const a = screen.getPrimaryDisplay().workArea;
    return { x: a.x + a.width - MINI.width - MARGIN, y: a.y + a.height - MINI.height - MARGIN };
  }

  function createMini() {
    mini = new BrowserWindow({
      ...MINI, frame: false, resizable: false, transparent: true, hasShadow: true,
      fullscreenable: false, minimizable: false, maximizable: false, show: false,
      title: 'Retrofy Mini', backgroundColor: '#00000000', webPreferences,
    });
    mini.setAlwaysOnTop(true, 'floating');
    mini.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    guard(mini.webContents);
    if (onConsole) mini.webContents.on('console-message', onConsole);
    const pos = settings.getMiniPos() || defaultMiniPos();
    mini.setPosition(Math.round(pos.x), Math.round(pos.y));
    mini.on('moved', () => { const [x, y] = mini.getPosition(); settings.setMiniPos({ x, y }); });
    mini.loadFile(path.join(rendererDir, 'mini.html'));
    return mini;
  }

  return {
    createMain,
    showMini() {
      if (!alive(mini)) createMini();
      mini.show();
      if (alive(main)) main.hide();
    },
    showMain() {
      if (!alive(main)) createMain();
      main.show();
      main.focus();
      if (alive(mini)) mini.hide();
    },
    main: () => main,
  };
}

module.exports = { createWindowManager, MINI };
