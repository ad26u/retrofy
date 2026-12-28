// @vitest-environment jsdom
import fs from 'node:fs';
import { readIvf, feedPlan, createClip } from '../../src/renderer/players3d/clip.mjs';
import { sayAt, rows, layout, SHEET } from '../../src/renderer/players3d/roomWords.mjs';
import { fitRoom, armFrame, movedOn, ROOM_OF } from '../../src/renderer/players3d/roomView.mjs';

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
test('the arm shows the picture made for its angle and height', () => {
  const arm = { yaw: [.03, -1.416, 100], lift: [-.06, -.033, -.006, .0205] };
  expect(armFrame(arm, .03, -.06)).toBe(0);
  expect(armFrame(arm, -1.416, .0205)).toBe(399);
  expect(armFrame(arm, -.7, 0)).toBe(50 * 4 + 2);
  expect(armFrame(arm, 5, 5)).toBe(3);                       // never outside what was made
});
test('after a change what played lies on the pile and what waited plays', () => {
  expect(movedOn({ top: 'a', now: 'b', next: 'c', new: 'd' })).toEqual({ top: 'b', now: 'c', next: 'd', new: 'a' });
});

// ---------- films ----------
const ivf = n => { const b = new ArrayBuffer(32 + n * 13), d = new DataView(b); d.setUint32(0, 0x444b4946); d.setUint16(6, 32, true); d.setUint16(12, 64, true); d.setUint16(14, 32, true); for (let i = 0; i < n; i++) { d.setUint32(32 + i * 13, 1, true); d.setUint8(44 + i * 13, i); } return b; };
test('a film is cut into its frames', () => {
  const f = readIvf(ivf(5)); expect([f.w, f.h, f.frames.length, f.frames[3][0]]).toEqual([64, 32, 5, 3]);
  expect(() => readIvf(new ArrayBuffer(40))).toThrow();
});
test('only what is needed is read: on from here, or from the last whole picture before it', () => {
  expect(feedPlan(5, 4, 30, 100)).toEqual([5, 5]);
  expect(feedPlan(9, 4, 30, 100)).toEqual([5, 9]);
  expect(feedPlan(40, 4, 30, 100)).toEqual([30, 40]);        // a whole picture lies in between
  expect(feedPlan(3, 200, 4, 400)).toEqual([0, 3]);
  expect(feedPlan(5, 5, 30, 100)).toBe(null);
  expect(feedPlan(99, 97, 30, 100, 3)).toEqual([98, 99]);
});
test('the frame asked for is the one that is there; others are let go', () => {
  const made = [], open = new Set();
  class Decoder { constructor(o) { this.o = o; } configure() {} close() {} decode(c) { const f = { timestamp: c.timestamp, close: () => open.delete(f) }; open.add(f); made.push(c.timestamp); this.o.output(f); } }
  class Chunk { constructor(o) { Object.assign(this, o); } }
  const seen = [], c = createClip(ivf(40), { gop: 10, ahead: 2, Decoder, Chunk, onFrame: i => seen.push(i) });
  c.seek(0); expect(c.index).toBe(0); c.seek(1); expect(c.index).toBe(1); c.seek(25); expect(c.index).toBe(25); c.seek(3); expect(c.index).toBe(3);
  for (let i = 4; i < 40; i++) { c.seek(i); expect(c.index).toBe(i); }
  expect(open.size).toBeLessThanOrEqual(3); c.close(); expect(open.size).toBe(0);
});
test('where films cannot be read the room says so instead of waiting', () => { const c = createClip(ivf(3), { Decoder: null }); c.seek(1); expect(c.dead).toBe(true); });

test('every room has all its pictures and a whole change of song', () => {
  for (const era of Object.values(ROOM_OF)) {
    const at = `src/renderer/rooms/${era}/`, info = JSON.parse(fs.readFileSync(`${at}room.json`, 'utf8'));
    const need = ['b.webp', 'w.webp', 'depth.webp', 'swap.ivf', ...(info.off ? ['off.webp', 'offw.webp'] : []), ...['arm', 'loop', 'light'].filter(k => info[k]).map(k => `${k}.ivf`), ...(era === 'tokyo' ? ['a.webp', 'city.webp'] : [])];
    for (const n of need) expect(fs.existsSync(`${at}${n}`), `${era}/${n}`).toBe(true);
    const film = n => { const b = fs.readFileSync(`${at}${n}.ivf`); return readIvf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
    expect(film('swap').frames.length, `${era} swap`).toBe(info.swap.n); expect(info.frames).toHaveLength(info.swap.n);
    if (info.arm) expect(film('arm').frames.length).toBe(info.arm.yaw[2] * info.arm.lift.length);
    for (const k of ['loop', 'light']) if (info[k]) expect(film(k).frames.length, `${era} ${k}`).toBe(info[k].n);
    // it ends exactly where it began, one place on
    const last = info.frames.at(-1).q, rest = info.rest.q, near = (a, b) => a.flat().forEach((v, i) => expect(Math.abs(v - b.flat()[i]), era).toBeLessThan(.02));
    near(last.now, rest.top); near(last.next, rest.now); near(last.new, rest.next);
  }
});

// ---------- the everyday view ----------
import { readHdr, lightOf } from '../../src/renderer/players3d/home.mjs';
test('the shelf has its wall, table and light for every era, by day and by night', () => {
  for (const e of Object.values(ROOM_OF)) for (const m of ['day', 'night']) {
    for (const k of ['wall.webp', 'desk.webp', 'env.hdr', ...(e === 'tokyo' ? ['cover.webp'] : [])]) expect(fs.existsSync(`src/renderer/home/${e}-${m}-${k}`), `${e}-${m}-${k}`).toBe(true);
    const b = fs.readFileSync(`src/renderer/home/${e}-${m}-env.hdr`), p = readHdr(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    expect(p.w).toBe(p.h * 2); expect(p.px.every(v => v >= 0 && Number.isFinite(v))).toBe(true); expect(Math.max(...p.px.subarray(0, 4000))).toBeGreaterThan(0);
    expect(lightOf(e, m === 'night').front[1]).toBeGreaterThan(0);
  }
  expect(() => readHdr(new ArrayBuffer(5000))).toThrow();
});
