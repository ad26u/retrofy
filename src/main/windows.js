const path = require('node:path');

const MINI = { width: 360, height: 112 };
const MARGIN = 24;
// The app is laid out for a window about 1360×840. In a bigger window (a 2K or 4K screen) everything grows with
// it, like turning up the page zoom; never smaller than designed, and at most twice the size.
const BASE = { width: 1360, height: 840 };
function uiZoom(w, h) {
  const k = Math.min(w / BASE.width, h / BASE.height);
  return Math.min(2, Math.max(1, Math.floor(k * 20) / 20));
}

// Where the window was last time, if that screen is still there (a second monitor may have been unplugged).
function lastPlace(saved, displays) {
  if (!saved) return null;
  const on = displays.find(({ workArea: a }) => saved.x + saved.width / 2 >= a.x && saved.x + saved.width / 2 < a.x + a.width && saved.y >= a.y - 40 && saved.y < a.y + a.height - 80);
  return on ? { x: Math.round(saved.x), y: Math.round(saved.y), width: Math.max(1024, Math.round(saved.width)), height: Math.max(680, Math.round(saved.height)) } : null;
}

function createWindowManager({ BrowserWindow, screen, settings, preload, rendererDir, guard = () => {}, onConsole = null }) {
  let main = null;
  let mini = null;
  const webPreferences = { preload, contextIsolation: true, nodeIntegration: false };
  const alive = w => w && !w.isDestroyed();

  function createMain() {
    const area = screen?.getPrimaryDisplay?.().workArea || { width: 1280, height: 800 };
    const back = lastPlace(settings?.getMainBounds?.(), screen?.getAllDisplays?.() || []);
    main = new BrowserWindow({
      width: Math.max(1280, Math.round(area.width * .78)), height: Math.max(800, Math.round(area.height * .82)), minWidth: 1024, minHeight: 680, ...back,
      title: 'Retrofy', backgroundColor: '#5ec8f5', webPreferences,
    });
    main.setMenuBarVisibility(false);
    guard(main.webContents);
    if (onConsole) main.webContents.on('console-message', onConsole);
    const fitZoom = () => { const [w, h] = main.getContentSize?.() || [1280, 800]; main.webContents.setZoomFactor?.(uiZoom(w, h)); };
    main.on('resize', fitZoom);
    let keep = null;
    const remember = () => { clearTimeout(keep); keep = setTimeout(() => { if (alive(main) && !main.isFullScreen?.() && !main.isMinimized?.() && !main.isMaximized?.() && main.getBounds) settings.setMainBounds?.(main.getBounds()); }, 400); };
    main.on('moved', remember); main.on('move', remember); main.on('resize', remember);
    main.on('show', fitZoom);   // the mini player shares the page zoom (same origin), so set it again on return
    main.webContents.on('did-finish-load', fitZoom);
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
    const one = () => mini.webContents.setZoomFactor?.(1);   // the mini player is always its own size
    mini.webContents.on('did-finish-load', one);
    mini.on('show', one);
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

module.exports = { uiZoom, lastPlace, createWindowManager, MINI };
