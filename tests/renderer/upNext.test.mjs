import { test, expect } from 'vitest';
import { nextInList, nextInQueue } from '../../src/renderer/upNext.mjs';
const T = n => ({ uri: 'u' + n }), L = [{ isSourceCover: true, uri: null }, T(1), T(2), T(3)];
test('in order the list says what comes next', () => {
  expect(nextInList(L, 'u1', false)).toBe(L[2]);
  expect(nextInList(L, 'u3', false)).toBe(null);
  expect(nextInList(L, 'other', false)).toBe(null);
  expect(nextInList(L, 'u1', true)).toBe(null);
});
test('Spotify\'s queue counts only once it knows the song that plays', () => {
  expect(nextInQueue([T(1), T(2)], 'u1')).toEqual({ track: T(2), late: false });
  expect(nextInQueue([T(1), T(1), T(4)], 'u1').track).toEqual(T(4));
  expect(nextInQueue([T(9), T(1)], 'u1')).toEqual({ track: null, late: true });
  expect(nextInQueue([], 'u1')).toEqual({ track: null, late: false });
});
