// @vitest-environment jsdom
import { createShelf3d } from '../../src/renderer/shelf3d.mjs';
import { trk, wait } from './helpers.mjs';

function shelf() {
  document.body.innerHTML = '<div id="library"><section id="scene"><div class="rig" id="rig"><div id="recs"></div></div></section><div id="deck"></div></div>';
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
  globalThis.cancelAnimationFrame = id => clearTimeout(id);
  const $ = id => document.getElementById(id);
  return createShelf3d({ host: $('library'), scene: $('scene'), recs: $('recs'), rigs: [$('rig')], lip: null, deckEl: $('deck'), deck: { slotRect: () => new DOMRect() } },
    { onSelect() {}, onUserSelect() {}, onPass() {}, onActivate() {}, onDrop() {}, onNearEnd() {} });
}

test('songs from a crate fly onto the shelf one after another, the front one first', async () => {
  const s = shelf();
  s.setItems(['a', 'b', 'c', 'd'].map(id => trk(id)));
  s.deal({ x: -400, y: 600 }, { stagger: 50, settle: 120 });
  const rec = i => document.querySelector(`#recs .rec[data-i="${i}"]`);
  expect(rec(0).classList.contains('deal')).toBe(true);
  expect(rec(0).style.animationDelay).toBe('0ms');
  expect(rec(2).style.animationDelay).toBe('100ms');
  expect(rec(1).style.getPropertyValue('--dx')).not.toBe('');
  await wait(400);
  expect(document.querySelectorAll('#recs .rec.deal')).toHaveLength(0);   // done: scrolling later doesn't replay it
});

test('with reduced motion the songs are simply there', () => {
  const s = shelf();
  window.matchMedia = q => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} });
  s.setItems(['a', 'b'].map(id => trk(id)));
  s.deal({ x: 0, y: 0 });
  expect(document.querySelectorAll('#recs .rec.deal')).toHaveLength(0);
  delete window.matchMedia;
});
