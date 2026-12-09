// @vitest-environment jsdom
import { createDeck } from '../../src/renderer/deck.mjs';

function fakeStage() {
  const calls = [];
  const s = {
    calls, canvas: document.createElement('canvas'),
    show: (name, track, color) => { calls.push(['show', name, track?.uri ?? null, color ?? null]); return Promise.resolve(); },
    insert: (t, color) => { calls.push(['insert', t.uri, color]); return Promise.resolve(); },
    eject: () => calls.push(['eject']),
    setPlaying: on => calls.push(['playing', on]),
    setLcd: x => calls.push(['lcd', x]),
    setProgress: (f, ms) => calls.push(['progress', f, ms]),
    thud: () => calls.push(['thud']),
    seatRect: () => new DOMRect(100, 200, 80, 80),
    set onAction(fn) { s.action = fn; },
  };
  return () => s;
}
const a = { id: 'a', uri: 'spotify:track:a', name: 'A', artists: 'X', imageUrl: null };
const b = { id: 'b', uri: 'spotify:track:b', name: 'B', artists: 'X', imageUrl: null };

test('with a real 3D stage the deck hands the song to the player instead of drawing it', async () => {
  const el = document.createElement('div');
  const make = fakeStage();
  const d = createDeck(el, { stage: make });
  const st = make();
  expect(d.realtime).toBe(true);
  d.setStyle('tapedeck');
  expect(el.classList.contains('gl')).toBe(true);
  expect(el.querySelector('.slot')).toBeNull();               // no drawn device
  d.setTrack(a);
  await d.landed;                                             // the 3D insert is what playFlow waits for
  d.setTrack({ ...a });                                       // the same song again (from polling) is not put in twice
  d.setTrack(b);
  expect(st.calls.filter(c => c[0] === 'insert').map(c => c[1])).toEqual(['spotify:track:a', 'spotify:track:b']);
  expect(st.calls.find(c => c[0] === 'insert')[2]).toMatch(/^#/);   // in the song's own colour
  d.setPlaying(true); d.setLcd('▶ B'); d.setProgress(.5, 1000);
  expect(st.calls.slice(-3)).toEqual([['playing', true], ['lcd', '▶ B'], ['progress', .5, 1000]]);
  d.setStyle('turntable');                                    // a new era: the same song sits in the new player
  expect(st.calls.at(-1)).toEqual(['show', 'turntable', 'spotify:track:b', expect.stringMatching(/^#/)]);
  d.setTrack(null);
  expect(st.calls.at(-1)).toEqual(['eject']);
  d.open(); d.close(); d.thud();                              // the drawn device's moves do nothing here
  expect(el.getAttribute('aria-label')).toMatch(/Turntable/);
});

test('without WebGL (or if the stage cannot start) the drawn device is used', () => {
  const el = document.createElement('div');
  const d = createDeck(el, { stage: () => null });
  expect(d.realtime).toBe(false);
  d.setStyle('tapedeck');
  expect(el.querySelector('.slot')).toBeTruthy();
});

test('a song dropped by hand goes to the seat, and the player\'s own buttons reach the app', () => {
  const el = document.createElement('div');
  const make = fakeStage();
  const d = createDeck(el, { stage: make });
  const got = [];
  d.onAction = a => got.push(a);
  make().action('next');
  expect(got).toEqual(['next']);
  expect(d.slotRect()).toMatchObject({ x: 100, y: 200, width: 80, height: 80 });
});
