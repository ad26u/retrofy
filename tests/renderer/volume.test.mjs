import { createVolume } from '../../src/renderer/volume.mjs';

const tick = () => new Promise(r => setTimeout(r, 0));

test('turning the volume shows at once and sends whole percents to Spotify', async () => {
  const sent = [];
  const v = createVolume({ send: async p => { sent.push(p); return true; } });
  const seen = [];
  v.onChange(s => seen.push(s.level));
  v.turn(0.426);
  expect(v.level).toBeCloseTo(0.426);
  expect(seen.at(-1)).toBeCloseTo(0.426);
  await tick();
  expect(sent).toEqual([43]);
});

test('a fast turn sends only the latest level while Spotify is still answering', async () => {
  const sent = []; let release;
  const v = createVolume({ send: p => { sent.push(p); return new Promise(r => { release = () => r(true); }); } });
  v.turn(.1); v.turn(.2); v.turn(.3); v.turn(.4);
  await tick();
  expect(sent).toEqual([10]);
  release(); await tick(); await tick();
  expect(sent).toEqual([10, 40]);
});

test('right after you turn it, Spotify\'s older reading does not pull the knob back', async () => {
  let t = 1000;
  const v = createVolume({ send: async () => true, now: () => t });
  v.fromSpotify(80);
  expect(v.level).toBeCloseTo(.8);
  v.turn(.3);
  t += 1000; v.fromSpotify(80);
  expect(v.level).toBeCloseTo(.3);
  t += 4000; v.fromSpotify(35);
  expect(v.level).toBeCloseTo(.35);
});

test('nudging (the mouse wheel on the player) moves from where it is and stays between 0 and 100', async () => {
  const v = createVolume({ send: async () => true });
  v.fromSpotify(98);
  v.nudge(.04); expect(v.level).toBe(1);
  v.fromSpotify(2);
  await new Promise(r => setTimeout(r, 0));
  const w = createVolume({ send: async () => true }); w.fromSpotify(2); w.nudge(-.04);
  expect(w.level).toBe(0);
});

test('a device whose volume Spotify will not change makes the knob say so and stop turning', async () => {
  const v = createVolume({ send: async () => ({ error: 'NO_VOLUME', message: 'no' }) });
  const seen = [];
  v.onChange(s => seen.push(s.fixed));
  v.fromSpotify(null);
  expect(v.fixed).toBe(true);
  v.fromSpotify(50);
  expect(v.fixed).toBe(false);
  v.turn(.6); await tick(); await tick();
  expect(v.fixed).toBe(true);
  const sentWhenFixed = [];
  const w = createVolume({ send: async p => { sentWhenFixed.push(p); return true; } });
  w.fromSpotify(null); w.turn(.9); await tick();
  expect(sentWhenFixed).toEqual([]);
});

test('the words for the level', () => {
  const v = createVolume({ send: async () => true });
  expect(v.words()).toBe('Volume');
  v.fromSpotify(62); expect(v.words()).toBe('Volume 62%');
  v.fromSpotify(null); expect(v.words()).toBe('Volume is fixed here');
});
