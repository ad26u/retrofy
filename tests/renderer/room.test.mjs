// @vitest-environment jsdom
import fs from 'node:fs';
import { sayAt, rows, layout, SHEET } from '../../src/renderer/players3d/roomWords.mjs';
import { fitRoom, nearest, ROOM_OF } from '../../src/renderer/players3d/roomView.mjs';

const track = { uri: 'u', name: 'Slow Signals', artists: 'Layl' };
const lyr = { kind: 'synced', lines: [{ t: 1000, text: 'the city hums' }, { t: 5000, text: '' }, { t: 9000, text: 'in amber light' }] };
const measure = (t, size) => t.length * size * .5;

test('the wall says the line being sung and how far into it the song is', () => {
  expect(sayAt(lyr, 0, track)).toMatchObject({ title: true, text: 'Slow Signals', next: 'Layl' });   // before the first line: the song's name
  const a = sayAt(lyr, 1000, track), b = sayAt(lyr, 2200, track);
  expect(a).toMatchObject({ key: 'l0', text: 'the city hums', part: 0 });
  expect(b.part).toBeGreaterThan(.3);
  expect(sayAt(lyr, 6000, track)).toMatchObject({ text: '♪', next: 'in amber light' });              // a gap in the song
  expect(sayAt(lyr, 9e6, track)).toMatchObject({ part: 1, next: '' });
});
test('without words that follow the song, the song\'s name is on the wall', () => {
  for (const l of [null, { kind: 'none', lines: [] }, { kind: 'plain', lines: [{ t: 0, text: 'x' }] }, { kind: 'instrumental' }]) expect(sayAt(l, 5000, track)).toMatchObject({ title: true, text: 'Slow Signals' });
});
test('long lines wrap, then shrink, and never leave their sheet', () => {
  const long = 'one more song before we go out tonight and then another one because the night is far too young to end';
  const fit = rows(long, measure, 172, SHEET.w - 40);
  expect(fit.rows.length).toBeLessThanOrEqual(3);
  expect(fit.size).toBeLessThan(172);
  for (const w of layout({ text: long, part: 1, next: 'and on' }, measure)) { expect(w.x + measure(w.word, w.size)).toBeLessThanOrEqual(SHEET.w); expect(w.y + w.size).toBeLessThanOrEqual(SHEET.h); }
});
test('words not sung yet are faint, sung ones are full; Arabic starts on the right', () => {
  const w = layout({ text: 'the city hums tonight', part: .3, next: '' }, measure);
  expect(w[0].a).toBeCloseTo(1); expect(w.at(-1).a).toBeLessThan(.4);
  const ar = layout({ text: 'نمشي على مهلنا', part: 1, next: 'والضوء يتبعنا' }, measure);
  expect(ar[0].rtl).toBe(true); expect(ar[0].x).toBe(SHEET.w - 20); expect(ar[1].x).toBeLessThan(ar[0].x);
});
test('the room always covers the window', () => {
  for (const [w, h] of [[1280, 800], [1920, 1080], [3440, 1440], [900, 1200]]) {
    const r = fitRoom(w, h);
    expect(r.w / r.h).toBeCloseTo(16 / 9);
    expect(r.x).toBeLessThanOrEqual(0); expect(r.y).toBeLessThanOrEqual(0);
    expect(r.x + r.w).toBeGreaterThanOrEqual(w - 1e-6); expect(r.y + r.h).toBeGreaterThanOrEqual(h - 1e-6);
  }
});
test('the closest prepared position is shown', () => {
  expect(nearest([0, .2, .5], .31)).toBe(1);
  expect(nearest([[0, 0], [-.5, 0], [-.5, .02], [-1, .02]], [-.52, .019])).toBe(2);
});
test('every room has all its pictures', () => {
  for (const era of Object.values(ROOM_OF)) {
    const at = `src/renderer/rooms/${era}/`, info = JSON.parse(fs.readFileSync(`${at}room.json`, 'utf8')), P = info.parts;
    const need = ['b', 'w', ...(P.arm ? P.arm.states.flatMap((_, i) => [`arm${i}`, `arm${i}w`]) : []), ...(P.lid ? P.lid.states.map((_, i) => `lid${i}`) : []), ...(P.empty ? ['empty'] : []), ...(P.clear ? ['clear'] : [])];
    for (const n of need) expect(fs.existsSync(`${at}${n}.webp`), `${era}/${n}`).toBe(true);
    for (const k of ['cover', 'next', 'words']) expect(info[k]).toHaveLength(4);
  }
  for (const e of Object.values(ROOM_OF)) for (const m of ['day', 'night']) for (const k of ['wall', 'table']) expect(fs.existsSync(`src/renderer/sets/${e}-${m}-${k}.webp`), `${e}-${m}-${k}`).toBe(true);
});
test('no moving part\'s picture reaches over the cover (it would bring its own black one)', () => {
  for (const era of Object.values(ROOM_OF)) {
    const { cam, cover, parts } = JSON.parse(fs.readFileSync(`src/renderer/rooms/${era}/room.json`, 'utf8'));
    const d = cam.look.map((v, i) => v - cam.pos[i]), f = d.map(v => v / Math.hypot(...d)), r = [-f[2], 0, f[0]].map((v, _, a) => v / Math.hypot(...a));   // the camera stands level
    const right = Math.max(...cover.map(c => { const q = c.map((v, i) => v - cam.pos[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return .5 + dot(q, r) / dot(q, f) / Math.tan(cam.hfov * Math.PI / 360) / 2; }));
    for (const k of ['arm', 'lid', 'empty']) if (parts[k]) expect(parts[k].box[0], `${era}/${k}`).toBeGreaterThanOrEqual(right);
  }
});
