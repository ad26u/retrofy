// @vitest-environment jsdom
import { createShelf3d } from '../../src/renderer/shelf3d.mjs';
import { trk, wait } from './helpers.mjs';

// The 3D shelf only draws. Which song is in front, clicks and drops stay with shelf3d, whoever draws it.
function shelf(over = {}) {
  document.body.innerHTML = '<div id="library"><section id="scene"><div class="rig" id="rig"><div id="recs"></div></div></section><div id="deck"></div></div>';
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
  globalThis.cancelAnimationFrame = id => clearTimeout(id);
  const $ = id => document.getElementById(id), log = [], view = {
    over: -1, seen: null, deals: 0,
    setTheme() {}, setItems(l) { this.items = l; }, resize() {}, markPlaying(u) { this.playing = u; }, hover(i) { this.hovered = i; return true; },
    frame(s) { this.seen = s; return false; }, pick() { return this.over; }, rect: () => new DOMRect(0, 0, 100, 100),
    zone: () => ({ left: 0, right: 1000, top: 0, bottom: 500 }), deal() { this.deals++; return 3; }, still: () => null,
  };
  const s = createShelf3d({ host: $('library'), scene: $('scene'), recs: $('recs'), rigs: [$('rig')], lip: null, deckEl: $('deck'), deck: { slotRect: () => new DOMRect() }, view },
    { onSelect() {}, onUserSelect: i => log.push(['select', i]), onPass() {}, onActivate: i => log.push(['play', i]), onDrop() {}, onNearEnd() {}, ...over });
  return { s, view, log, scene: $('scene') };
}

test('with the 3D shelf no page elements are made for the songs', async () => {
  const { s, view } = shelf();
  s.setItems(['a', 'b', 'c'].map(id => trk(id)));
  await wait(60);
  expect(view.items).toHaveLength(3);
  expect(view.seen.f).toBe(0);
  expect(document.querySelectorAll('#recs .rec')).toHaveLength(0);
});

test('clicking a song brings it to the front, and clicking the one in front plays it', async () => {
  const { s, view, log, scene } = shelf();
  s.setItems(['a', 'b', 'c'].map(id => trk(id)));
  await wait(40);
  view.over = 2; scene.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 5, clientY: 5 }));
  await wait(900);
  expect(Math.round(view.seen.f)).toBe(2);
  scene.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 5, clientY: 5 }));
  scene.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 5, clientY: 5 }));
  await wait(40);
  expect(log.some(([k, i]) => k === 'play' && i === 2)).toBe(true);
  log.length = 0; view.over = -1; scene.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 5, clientY: 5 }));
  expect(log).toEqual([]);   // the bare shelf does nothing
});

test('songs from a crate are dealt by the 3D shelf', () => {
  const { s, view } = shelf();
  s.setItems(['a', 'b', 'c'].map(id => trk(id)));
  expect(s.deal()).toBe(3); expect(view.deals).toBe(1);
});
