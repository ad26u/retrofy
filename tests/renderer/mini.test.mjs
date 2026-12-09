// @vitest-environment jsdom
import fs from 'node:fs';
import { trk, until, wait } from './helpers.mjs';

const html = fs.readFileSync('src/renderer/mini.html', 'utf8');
const miniBody = html.slice(html.indexOf('<body'), html.indexOf('</body>') + 7).replace(/<script[\s\S]*?<\/script>/g, '');
let state, calls;

beforeAll(async () => {
  document.documentElement.innerHTML = '<head></head>' + miniBody.replace(/^<body[^>]*>/, '').replace('</body>', '');
  const tag = /<body([^>]*)>/.exec(miniBody)[1];
  for (const m of tag.matchAll(/([\w-]+)="([^"]*)"/g)) document.body.setAttribute(m[1], m[2]);
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  localStorage.setItem('aero.theme', 'ipod');
  localStorage.setItem('aero.dark', 'on');
  calls = [];
  state = { track: trk('a'), isPlaying: true, progressMs: 30000, durationMs: 200000, shuffle: false };
  window.aero = {
    player: {
      state: async () => state,
      toggle: async () => { calls.push('toggle'); return true; },
      next: async () => { calls.push('next'); return true; },
      previous: async () => { calls.push('previous'); return true; },
    },
    win: { main: async () => { calls.push('main'); return true; } },
  };
  await import('../../src/renderer/mini.mjs');
}, 15000);

const $ = id => document.getElementById(id);

test('shows the song, artist and cover, in your theme and dark mode', async () => {
  expect(await until(() => $('m-title').textContent === 'Song a')).toBe(true);
  expect($('m-artist').textContent).toBe('Artist');
  expect($('m-art').style.backgroundImage).toContain('https://i.scdn.co/a');
  expect(document.body.dataset.theme).toBe('ipod');
  expect(document.body.classList.contains('dark')).toBe(true);
  expect($('m-play').title).toBe('Pause');
});

test('time bar moves', async () => {
  const fill = () => 100 - Number($('m-fill').style.getPropertyValue('--fill')) * 100;
  const a = fill(); await wait(300); const b = fill();
  expect(a).toBeGreaterThan(80); expect(b).toBeLessThan(a);
});

test('buttons control Spotify, and play/pause flips right away', async () => {
  $('m-play').click();
  expect($('m-play').title).toBe('Play');
  $('m-next').click(); $('m-prev').click();
  await wait(20);
  expect(calls).toEqual(['toggle', 'next', 'previous']);
});

test('expand opens the big window again (button or double-click)', async () => {
  calls.length = 0;
  $('m-expand').click();
  document.getElementById('mini').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  await wait(10);
  expect(calls).toEqual(['main', 'main']);
});

test('follows theme / dark changes made in the big window', () => {
  localStorage.setItem('aero.theme', 'tokyo');
  window.dispatchEvent(new StorageEvent('storage', { key: 'aero.theme', newValue: 'tokyo' }));
  expect(document.body.dataset.theme).toBe('tokyo');
  localStorage.setItem('aero.dark', 'off');
  window.dispatchEvent(new StorageEvent('storage', { key: 'aero.dark', newValue: 'off' }));
  expect(document.body.classList.contains('dark')).toBe(false);
});

test('when nothing plays it says so', async () => {
  state = null;
  expect(await until(() => $('m-title').textContent === 'Nothing playing', 4000)).toBe(true);
}, 8000);
