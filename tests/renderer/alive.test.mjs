// @vitest-environment jsdom
import fs from 'node:fs';
import { createDeck } from '../../src/renderer/deck.mjs';
import { attachLife } from '../../src/renderer/deviceLife.mjs';

test('every device sits in its own 3D body with a soft shadow under it', () => {
  const el = document.createElement('div');
  const d = createDeck(el);
  for (const s of ['turntable', 'tapedeck', 'cdplayer', 'minidisc', 'dock']) {
    d.setStyle(s);
    expect(el.querySelector(':scope > .dshadow')).toBeTruthy();
    expect(el.querySelector(':scope > .dev3d .slot')).toBeTruthy();
  }
});

test('putting something in lands with weight: the device gives a little and settles', async () => {
  const el = document.createElement('div');
  const d = createDeck(el);
  d.setStyle('turntable');
  d.thud();
  expect(el.classList.contains('thud')).toBe(true);
  await new Promise(r => setTimeout(r, 800));
  expect(el.classList.contains('thud')).toBe(false);
});

test('the device leans toward your mouse when you come near, and rests when you leave', async () => {
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
  const host = document.createElement('div'), el = document.createElement('div');
  host.appendChild(el); document.body.appendChild(host);
  el.getBoundingClientRect = () => ({ left: 900, right: 1200, top: 500, bottom: 740, width: 300, height: 240 });
  attachLife(el, host);
  host.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 1180, clientY: 520 }));
  await new Promise(r => setTimeout(r, 400));
  const ry = parseFloat(el.style.getPropertyValue('--ry')), rx = parseFloat(el.style.getPropertyValue('--rx'));
  expect(ry).toBeGreaterThan(1);       // mouse on the right: it turns toward it
  expect(rx).toBeGreaterThan(0.5);     // mouse near the top: it tips up toward it
  host.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 100, clientY: 100 }));
  await new Promise(r => setTimeout(r, 1500));
  expect(Math.abs(parseFloat(el.style.getPropertyValue('--ry')))).toBeLessThan(0.3);
});

test('the song line in the bar shows how far the song has played, with a handle at the end', () => {
  const eras = fs.readFileSync('src/renderer/styles/eras.css', 'utf8');
  expect(eras).toMatch(/body\[data-theme\] #library \.dock \.ctls \.bar i\{[^}]*width:100%/);
  expect(eras).toMatch(/body\[data-theme\] #library \.dock \.ctls \.bar::after\{[^}]*left:calc\(var\(--p,0\) \* 100%\)/);
});
