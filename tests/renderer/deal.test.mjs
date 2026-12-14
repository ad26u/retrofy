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

test('songs from a crate slide in along the shelf and line up, the far end first and the front one last', async () => {
  const s = shelf();
  s.setItems(['a', 'b', 'c', 'd'].map(id => trk(id)));
  s.deal({ stagger: 50, settle: 120 });
  const rec = i => document.querySelector(`#recs .rec[data-i="${i}"]`);
  expect(rec(0).classList.contains('deal')).toBe(true);
  expect(rec(3).style.animationDelay).toBe('0ms');     // the far end fills first...
  expect(rec(2).style.animationDelay).toBe('50ms');
  expect(rec(0).style.animationDelay).toBe('150ms');   // ...and the one in front comes last
  // each starts off the shelf's left end, so nothing crosses the shelf or the middle of the screen
  const dx = i => parseFloat(rec(i).style.getPropertyValue('--dx'));
  expect(dx(0)).toBeLessThan(0);
  expect(dx(3)).toBeLessThan(dx(0));
  await wait(400);
  expect(document.querySelectorAll('#recs .rec.deal')).toHaveLength(0);   // done: scrolling later doesn't replay it
});

test('with reduced motion the songs are simply there', () => {
  const s = shelf();
  window.matchMedia = q => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} });
  s.setItems(['a', 'b'].map(id => trk(id)));
  s.deal({});
  expect(document.querySelectorAll('#recs .rec.deal')).toHaveLength(0);
  delete window.matchMedia;
});
