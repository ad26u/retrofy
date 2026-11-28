// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';
import { nextStyle, STYLES } from '../../src/renderer/deck.mjs';

test('styles cycle discman → tray → boombox → discman', () => {
  expect(STYLES).toEqual(['discman', 'tray', 'boombox']);
  expect(nextStyle('discman')).toBe('tray');
  expect(nextStyle('boombox')).toBe('discman');
  expect(nextStyle('nonsense')).toBe('discman');
});

test('dropping a song on the device plays it', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const calls = [];
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  a.player.play = async (...args) => { calls.push(args); return true; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);

  const deck = document.getElementById('deck');

  const cover = document.querySelectorAll('#stack .cover')[2];
  expect(cover.getAttribute('draggable')).toBe('true');
  const over = new Event('dragover', { bubbles: true, cancelable: true });
  over.dataTransfer = { dropEffect: '', types: ['text/aero-index'] };
  deck.dispatchEvent(over);
  expect(deck.classList.contains('open')).toBe(true);
  const drop = new Event('drop', { bubbles: true, cancelable: true });
  drop.dataTransfer = { getData: t => (t === 'text/aero-index' ? '2' : '') };
  deck.dispatchEvent(drop);
  expect(await until(() => calls.length === 1)).toBe(true);
  expect(calls[0][1].id).toBe('c');
  expect(await until(() => deck.classList.contains('playing'))).toBe(true);
  expect(deck.classList.contains('open')).toBe(false);
}, 20000);

import fs from 'node:fs';
test('deck is centred over the control panel and sits high enough that the song name is not covered', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const px = (rule, prop) => Number(css.match(new RegExp(`\\${rule}\\{[^}]*?${prop}:(\\d+)px`))[1]);
  const panelCentre = px('.panel', 'right') + px('.panel', 'width') / 2;
  const deckCentre = px('.deck', 'right') + px('.deck', 'width') / 2;
  expect(deckCentre).toBe(panelCentre);
  const top = Number(css.match(/\.deck\{[^}]*top:calc\(50% - (\d+)px\)/)[1]);
  expect(top).toBeGreaterThanOrEqual(300);
});

test('panel starts below the deck (no vertical translate), so the LCD is never covered', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const panel = css.match(/\.panel\{[^}]*\}/)[0];
  expect(panel).not.toMatch(/translateY\(-50%\)/);
  const panelTop = Number(panel.match(/top:calc\(50% \+ (\d+)px\)/)[1]);
  const deckTop = -Number(css.match(/\.deck\{[^}]*top:calc\(50% - (\d+)px\)/)[1]);
  const deckH = Number(css.match(/\.deck\{[^}]*height:(\d+)px/)[1]);
  const lcdBelow = 34;
  expect(panelTop).toBeGreaterThan(deckTop + deckH - 5 + lcdBelow - 30);
});
