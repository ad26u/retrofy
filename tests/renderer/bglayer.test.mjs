// @vitest-environment jsdom
import fs from 'node:fs';
import { createBackgroundLayer } from '../../src/renderer/background.mjs';
import { until } from './helpers.mjs';

test('cover background layer does not reuse the stack .cover class (it would shrink to 210px)', async () => {
  document.body.innerHTML = '<div id="h"></div>';
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 0);
  createBackgroundLayer(document.getElementById('h')).show({ type: 'cover', url: 'https://x/a.jpg' });
  await until(() => document.querySelector('#h .bg-layer'));
  const layer = document.querySelector('#h .bg-layer');
  expect(layer.classList.contains('cover')).toBe(false);
  expect(layer.classList.contains('bg-cover')).toBe(true);
  expect(layer.querySelectorAll('.fog')).toHaveLength(2);
  expect(layer.querySelector('.fog').style.backgroundImage).toContain('https://x/a.jpg');
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/\.bg-layer\.bg-cover\{/);
});

test('whole cover is shown uncropped in the middle, sides filled with a blurred copy', async () => {
  document.body.innerHTML = '<div id="h2"></div>';
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 0);
  createBackgroundLayer(document.getElementById('h2')).show({ type: 'cover', url: 'https://x/b.jpg' });
  await until(() => document.querySelector('#h2 .bg-layer'));
  const layer = document.querySelector('#h2 .bg-layer');
  const full = layer.querySelector('.full');
  expect(full).not.toBeNull();
  expect(full.style.backgroundImage).toContain('https://x/b.jpg');
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const fullRule = css.match(/\.bg-cover \.full\{[^}]*\}/)[0];
  expect(fullRule).toMatch(/background-size:contain/);
  expect(fullRule).toMatch(/aspect-ratio:1\/1/);
  const blur = Number((fullRule.match(/blur\((\d+)px\)/) || [0, 0])[1]);
  expect(blur).toBeLessThanOrEqual(6);
  expect(css).toMatch(/body\.no-blur \.bg-cover \.full\{filter:none\}/);
  const fill = css.match(/\.fog\.a\{[^}]*\}/)[0];
  expect(Number(fill.match(/blur\((\d+)px\)/)[1])).toBeGreaterThanOrEqual(30);
});
