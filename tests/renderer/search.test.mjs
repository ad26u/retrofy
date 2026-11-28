// @vitest-environment jsdom
import { body, trk, until, wait, fakeAero } from './helpers.mjs';

const calls = [];
let delays = {};
beforeAll(async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const a = fakeAero();
  a.library.search = async q => { calls.push(q); await wait(delays[q] || 0); return { tracks: [trk(q.replace(/\W/g, '') || 'x')], nextOffset: null }; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  await until(() => document.getElementById('library').classList.contains('on'));
}, 15000);

const input = () => document.getElementById('search-input');
const type = v => { input().value = v; input().dispatchEvent(new Event('input')); };
const title = () => document.getElementById('sel-title').textContent;

test('the same words (even with extra spaces) are not searched twice', async () => {
  calls.length = 0;
  type('daft'); await wait(500);
  type('daft  '); await wait(500);
  expect(calls).toEqual(['daft']);
});

test('Enter searches right away', async () => {
  calls.length = 0;
  type('punk');
  input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await wait(50);
  expect(calls).toEqual(['punk']);
  await wait(500);
  expect(calls).toEqual(['punk']); // the pending timer does not search again
});

test('a slow older answer never replaces the newer one', async () => {
  delays = { slowold: 600 };
  type('slowold'); await wait(450);
  type('newer'); await wait(450);
  await wait(500);
  expect(title()).toBe('Song newer');
  delays = {};
});
