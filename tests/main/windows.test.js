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
