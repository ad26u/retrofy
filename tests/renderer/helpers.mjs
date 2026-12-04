import fs from 'node:fs';
export const body = fs.readFileSync('src/renderer/index.html', 'utf8').split(/<body[^>]*>/)[1].split('<script')[0];
export const trk = (id, img = 'https://i.scdn.co/' + id) => ({ id, uri: 'spotify:track:' + id, name: 'Song ' + id, artists: 'Artist', imageUrl: img, durationMs: 200000 });
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await wait(50); } return false; };
export function fakeAero(over = {}) {
  return {
    auth: { status: async () => 'ready', setClientId: async () => true, login: async () => true },
    library: { sources: async () => [{ kind: 'liked', id: 'liked', uri: null, name: 'Liked Songs', imageUrl: null, listable: true }], tracks: async () => ({ tracks: [trk('a')], nextOffset: null }), search: async () => ({ tracks: [], nextOffset: null }) },
    player: { play: async () => true, state: async () => null, queue: async () => [], toggle: async () => true, next: async () => true, previous: async () => true, seek: async () => true },
    bg: { get: async () => null, pick: async () => null, remove: async () => true },
    ...over,
  };
}
// The shelf: items by their place in the list, and playing the one in front with a plain click.
export const rec = i => document.querySelector(`#recs .rec[data-i="${i}"]`);
export const isFront = i => !!rec(i)?.classList.contains('front');
export function clickFront(i) {
  const ev = (type, target) => target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: 10, clientY: 10 }), { pointerId: 1 }));
  ev('pointerdown', rec(i).querySelector('.face') || rec(i));
  ev('pointerup', document.getElementById('scene'));
}
