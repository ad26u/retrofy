const { createWindowManager } = require('../../src/main/windows');

function fakeWin(opts) {
  const w = { opts, shown: false, focused: false, destroyed: false, loaded: null, pos: null, handlers: {}, top: null,
    show() { this.shown = true; }, hide() { this.shown = false; }, focus() { this.focused = true; },
    isDestroyed() { return this.destroyed; }, isVisible() { return this.shown; },
    loadFile(f) { this.loaded = f; }, setPosition(x, y) { this.pos = [x, y]; }, getPosition() { return this.pos || [0, 0]; },
    setAlwaysOnTop(v, lvl) { this.top = [v, lvl]; }, setVisibleOnAllWorkspaces() {}, setMenuBarVisibility() {},
    on(ev, fn) { this.handlers[ev] = fn; }, once(ev, fn) { this.handlers[ev] = fn; }, webContents: { on() {}, setWindowOpenHandler() {} } };
  return w;
}
function setup(saved = null) {
  const made = [];
  let savedPos = saved;
  const BrowserWindow = function (opts) { const w = fakeWin(opts); made.push(w); return w; };
  const wm = createWindowManager({
    BrowserWindow, preload: '/p.js', rendererDir: '/r',
    screen: { getPrimaryDisplay: () => ({ workArea: { x: 0, y: 25, width: 1440, height: 875 } }) },
    settings: { getMiniPos: () => savedPos, setMiniPos: p => { savedPos = p; } },
    guard: () => {},
  });
  return { wm, made, saved: () => savedPos };
}

test('mini player: small, frameless, always on top, opens bottom-right and hides the big window', () => {
  const { wm, made } = setup();
  const main = wm.createMain();
  main.show();
  wm.showMini();
  const mini = made[1];
  expect(mini.opts).toMatchObject({ frame: false, resizable: false, transparent: true });
  expect(mini.opts.width).toBeLessThanOrEqual(400);
  expect(mini.loaded.replace(/\\/g, '/')).toBe('/r/mini.html');   // Windows paths use backslashes
  expect(mini.top[0]).toBe(true);
  expect(mini.pos[0] + mini.opts.width).toBeLessThanOrEqual(1440);
  expect(mini.pos[0]).toBeGreaterThan(1000);
  expect(mini.pos[1]).toBeGreaterThan(600);
  expect(mini.shown).toBe(true);
  expect(main.shown).toBe(false);
});

test('back to the big window hides the mini player; reopening reuses it', () => {
  const { wm, made } = setup();
  const main = wm.createMain();
  wm.showMini(); wm.showMain();
  expect(main.shown).toBe(true);
  expect(made[1].shown).toBe(false);
  wm.showMini();
  expect(made).toHaveLength(2);
});

test('the mini player remembers where you dragged it', () => {
  const { wm, made, saved } = setup({ x: 40, y: 60 });
  wm.createMain();
  wm.showMini();
  expect(made[1].pos).toEqual([40, 60]);
  made[1].setPosition(300, 200);
  made[1].handlers.moved();
  expect(saved()).toEqual({ x: 300, y: 200 });
});

test('if the big window was closed, expanding opens it again', () => {
  const { wm, made } = setup();
  const main = wm.createMain();
  wm.showMini();
  main.destroyed = true;
  wm.showMain();
  expect(made).toHaveLength(3);
  expect(made[2].shown).toBe(true);
});

test('on a big screen everything grows with the window (2K, 4K), and on a laptop it stays as designed', () => {
  const { uiZoom } = require('../../src/main/windows');
  expect(uiZoom(1280, 800)).toBe(1);
  expect(uiZoom(1024, 680)).toBe(1);              // never smaller than designed
  expect(uiZoom(2560, 1392)).toBe(1.65);          // a 2K screen, window filling it
  expect(uiZoom(3840, 2100)).toBe(2);             // capped
  expect(uiZoom(2560, 800)).toBe(1);              // a wide, short window: height decides
});

test('the main window applies that zoom when it loads and whenever it is resized, and opens larger on a big screen', () => {
  const zooms = [];
  const made = [];
  const BrowserWindow = function (opts) {
    const w = { opts, handlers: {}, wc: {}, size: [opts.width, opts.height],
      setMenuBarVisibility() {}, loadFile() {}, on(ev, fn) { this.handlers[ev] = fn; }, getContentSize() { return this.size; },
      webContents: { on(ev, fn) { w.wc[ev] = fn; }, setZoomFactor(f) { zooms.push(f); }, setWindowOpenHandler() {} } };
    made.push(w); return w;
  };
  const wm = createWindowManager({
    BrowserWindow, preload: '/p.js', rendererDir: '/r',
    screen: { getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 2560, height: 1392 } }) },
    settings: { getMiniPos: () => null, setMiniPos() {} },
  });
  const main = wm.createMain();
  expect(main.opts.width).toBeGreaterThan(1280);
  main.wc['did-finish-load']();
  main.size = [2560, 1392]; main.handlers.resize();
  expect(zooms.at(-1)).toBe(1.65);
  main.size = [1300, 820]; main.handlers.resize();
  expect(zooms.at(-1)).toBe(1);
});

test('the window opens where it was last time, on that screen, unless the screen is gone', () => {
  const { lastPlace } = require('../../src/main/windows');
  const one = { workArea: { x: 0, y: 0, width: 1920, height: 1040 } }, two = { workArea: { x: 1920, y: 0, width: 2560, height: 1400 } };
  const there = { x: 2100, y: 60, width: 1700, height: 1000 };
  expect(lastPlace(there, [one, two])).toEqual(there);
  expect(lastPlace(there, [one])).toBeNull();
  expect(lastPlace(null, [one])).toBeNull();
  expect(lastPlace({ ...there, x: 10, width: 300, height: 200 }, [one])).toMatchObject({ width: 1024, height: 680 });
});
