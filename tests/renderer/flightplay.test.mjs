// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';

test('playing the selected song sends its cover flying to the device (not on drag-drop)', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  window.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
  localStorage.clear();
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b')], nextOffset: null });
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  document.querySelectorAll('#stack .cover')[0].click();
  expect(await until(() => document.querySelector('.flight'), 500)).toBe(true);
  expect(document.querySelector('.flight').style.backgroundImage).toContain('https://i.scdn.co/a');
  const deckEl = document.getElementById('deck');
  expect(deckEl.classList.contains('flying')).toBe(true);   // device waits for the cover
  expect(deckEl.classList.contains('flown')).toBe(true);    // and skips its own second insert
  expect(await until(() => !deckEl.classList.contains('flying'), 3000)).toBe(true);
  expect(await until(() => !deckEl.classList.contains('flown'), 4000)).toBe(true); // cleared when the deck closes
}, 15000);
