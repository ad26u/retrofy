import { resolveBackground } from '../../src/renderer/background.mjs';

test('custom background wins for its source', () =>
  expect(resolveBackground({ source: { kind: 'playlist', id: 'p' }, selectedTrack: { imageUrl: 'a' }, nowPlaying: null, custom: { type: 'video', url: 'v' } })).toEqual({ type: 'video', url: 'v' }));
test('no custom → selected track cover', () =>
  expect(resolveBackground({ source: { kind: 'album', id: 'x' }, selectedTrack: { imageUrl: 'a' }, nowPlaying: null, custom: null })).toEqual({ type: 'cover', url: 'a' }));
test('search also uses the selected song cover (Ahmad, one-page redesign)', () =>
  expect(resolveBackground({ source: { kind: 'search', id: 'search:q' }, selectedTrack: { imageUrl: 'a' }, nowPlaying: { imageUrl: 'n' }, custom: null })).toEqual({ type: 'cover', url: 'a' }));
test('nothing selected falls back to now playing cover', () =>
  expect(resolveBackground({ source: { kind: 'search', id: 'search:q' }, selectedTrack: null, nowPlaying: { imageUrl: 'n' }, custom: null })).toEqual({ type: 'cover', url: 'n' }));
test('no image anywhere → null', () =>
  expect(resolveBackground({ source: { kind: 'album', id: 'x' }, selectedTrack: { imageUrl: null }, nowPlaying: null, custom: null })).toBeNull());
test('search ignores a custom background even if one is passed', () =>
  expect(resolveBackground({ source: { kind: 'search', id: 'search:q' }, selectedTrack: { imageUrl: 'a' }, nowPlaying: null, custom: { type: 'image', url: 'c' } })).toEqual({ type: 'cover', url: 'a' }));

import { playerBackgroundOwner } from '../../src/renderer/background.mjs';
test('player owner: context uri match wins', () => {
  const sources = [{ id: 'p', uri: 'spotify:playlist:p' }];
  expect(playerBackgroundOwner({ sources, contextUri: 'spotify:playlist:p', startedSource: { id: 'liked', uri: null } }).id).toBe('p');
});
test('player owner: liked (no context) uses the source the app started', () => {
  expect(playerBackgroundOwner({ sources: [], contextUri: null, startedSource: { id: 'liked', kind: 'liked', uri: null } }).id).toBe('liked');
});
test('player owner: other context than the started one → none', () => {
  expect(playerBackgroundOwner({ sources: [], contextUri: 'spotify:album:z', startedSource: { id: 'liked', uri: null } })).toBeNull();
});
