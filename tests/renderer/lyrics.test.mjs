// @vitest-environment jsdom
import fs from 'node:fs';
import { body, trk, until, fakeAero } from './helpers.mjs';
import { currentLine, lyricView } from '../../src/renderer/lyrics.mjs';

const L = [{ t: 0, text: 'One' }, { t: 4000, text: '' }, { t: 9000, text: 'Two' }, { t: 12000, text: 'Three' }];

test('currentLine finds the line being sung', () => {
  expect(currentLine(L, -5)).toBe(-1);
  expect(currentLine(L, 100)).toBe(0);
  expect(currentLine(L, 9500)).toBe(2);
  expect(currentLine(L, 99999)).toBe(3);
});

test('lyricView covers every state, with ♪ for gaps and long intros', () => {
  expect(lyricView({ kind: 'loading' }, 0)).toMatchObject({ state: 'loading', cur: '' });
  expect(lyricView({ kind: 'instrumental', lines: [] }, 0)).toMatchObject({ state: 'instrumental', cur: '♪ Instrumental' });
  expect(lyricView({ kind: 'none', lines: [] }, 0)).toMatchObject({ state: 'none', cur: 'No lyrics found' });
  expect(lyricView({ kind: 'synced', lines: L }, 9500)).toMatchObject({ state: 'synced', prev: '♪', cur: 'Two', next: 'Three' });
  expect(lyricView({ kind: 'synced', lines: L }, 5000)).toMatchObject({ cur: '♪ ♪ ♪' });
  expect(lyricView({ kind: 'synced', lines: [{ t: 8000, text: 'Late' }] }, 1000)).toMatchObject({ cur: '♪ ♪ ♪', next: 'Late' });
  expect(lyricView({ kind: 'plain', lines: L }, 9500)).toMatchObject({ state: 'plain', cur: 'Two', note: 'Not synced' });
});

test('smooth list: all lines rendered, current one marked, list glides with a transition; fixed column; focus splits left/right', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/#lyr-list\{[^}]*transition:transform [.\d]+s cubic-bezier/);
  expect(css).toMatch(/#lyr-list \.ln\{[^}]*transition:[^}]*opacity/);
  const box = css.match(/\n#lyrics\{[^}]*\}/)[0];
  for (const p of ['left:', 'right:', 'top:', 'bottom:', 'mask']) expect(box).toContain(p);
  expect(css).toMatch(/body\.focus \.deck\{[^}]*left:25%/);
  expect(css).toMatch(/body\.focus #lyrics\{[^}]*left:5\d%/);
});

test('every theme styles the lyrics box', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  for (const t of ['aero', 'psp', 'xp', 'ipod', 'y2k']) expect(css).toContain(`[data-theme="${t}"] #lyrics`);
});

test('lyrics load for the playing song, the toggle hides them and is remembered', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const a = fakeAero();
  const asked = [];
  a.player.state = async () => ({ track: trk('a'), contextUri: null, isPlaying: true, progressMs: 500, durationMs: 200000 });
  a.lyrics = { get: async t => { asked.push(t.id); return { kind: 'synced', lines: [{ t: 0, text: 'Placeholder line' }] }; } };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.querySelector('#lyr-list .cur')?.textContent === 'Placeholder line', 6000)).toBe(true);
  expect(asked).toEqual(['a']);
  const btn = document.getElementById('lyrics-btn');
  expect(btn.textContent).toBe('Lyrics: On');
  btn.click();
  expect(document.getElementById('lyrics').hidden).toBe(true);
  expect(localStorage.getItem('aero.lyrics')).toBe('off');
}, 20000);

test('lyrics list marks the current line by time and neighbours by distance', async () => {
  const { renderLyricsList, markLyrics } = await import('../../src/renderer/lyricsView.mjs');
  const host = document.createElement('div');
  host.innerHTML = '<div id="lyr-list"></div><div id="lyr-msg"></div>';
  document.body.appendChild(host);
  renderLyricsList(host, { kind: 'synced', lines: [{ t: 0, text: 'A' }, { t: 1000, text: '' }, { t: 2000, text: 'B' }, { t: 3000, text: 'C' }] });
  const lines = host.querySelectorAll('#lyr-list .ln');
  expect(lines).toHaveLength(4);
  expect(lines[1].textContent).toBe('♪ ♪ ♪');
  markLyrics(host, 2);
  expect(lines[2].classList.contains('cur')).toBe(true);
  expect(lines[1].classList.contains('d1')).toBe(true);
  expect(lines[0].classList.contains('d2')).toBe(true);
  renderLyricsList(host, { kind: 'instrumental', lines: [] });
  expect(host.querySelectorAll('#lyr-list .ln')).toHaveLength(0);
  expect(host.querySelector('#lyr-msg').textContent).toBe('♪ Instrumental');
});
