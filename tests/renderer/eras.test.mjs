// @vitest-environment jsdom
import { itemHTML, mediaHTML, artVar, colorFor, eraOf } from '../../src/renderer/eras.mjs';
import { createDeck } from '../../src/renderer/deck.mjs';

const t = { id: 'x1', uri: 'spotify:track:x1', name: 'Paper <Moons>', artists: 'Lila', imageUrl: "https://i.scdn.co/image/ab'c (1)" };

test('each era puts its own thing on the shelf', () => {
  expect(mediaHTML('vinyls', t)).toContain('class="disc"');
  expect(mediaHTML('y2k', t)).toContain('cassette v');
  expect(mediaHTML('y2k', t, 'device')).toMatch(/class="cassette"/);
  expect(mediaHTML('aero', t)).toContain('class="cd"');
  expect(mediaHTML('tokyo', t)).toContain('class="md"');
  expect(mediaHTML('tokyo', t)).toContain('Paper &lt;Moons&gt;');
  expect(mediaHTML('ipod', t)).toContain('class="sq"');
  for (const th of ['vinyls', 'y2k', 'aero', 'tokyo', 'ipod']) expect(itemHTML(th, t)).toMatch(/^<div class="rec"[\s\S]*class="media"/);
});

test('titles are escaped and cover links cannot break out of the style', () => {
  expect(itemHTML('y2k', t)).toContain('Paper &lt;Moons&gt;');
  const v = artVar(t.imageUrl);
  expect(v.startsWith("--art:url('")).toBe(true);
  expect(v.slice(11, -2)).not.toMatch(/['"()\s]/);
  expect(artVar(null)).toBe('--art:none');
});

test('colours are stable per song, and words follow the era', () => {
  expect(colorFor('vinyls', t)).toBe(colorFor('vinyls', { ...t }));
  expect(eraOf('vinyls').many).toBe('records');
  expect(eraOf('y2k').one).toBe('tape');
  expect(eraOf('tokyo').one).toBe('MiniDisc');
  expect(eraOf('nope')).toBe(eraOf('vinyls'));
});

test('the device shows the playing song in its slot, in its own era', () => {
  const el = document.createElement('div');
  const d = createDeck(el);
  d.setStyle('minidisc');
  expect(el.className).toBe('deck dev-minidisc');
  d.setTrack(t);
  expect(el.querySelector('.slot .md b').textContent).toBe('Paper <Moons>');
  expect(el.classList.contains('has-disc')).toBe(true);
  d.setStyle('turntable');
  expect(el.querySelector('.slot .disc')).toBeTruthy();   // same song, now a record
  d.open(); d.setPlaying(true);
  expect(el.classList.contains('playing')).toBe(false);   // not while the lid/tray is open
  d.close(); d.setPlaying(true);
  expect(el.classList.contains('playing')).toBe(true);
  d.setTrack(null);
  expect(el.querySelector('.slot').innerHTML).toBe('');
});
