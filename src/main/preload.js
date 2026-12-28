const { contextBridge, ipcRenderer } = require('electron');

const call = ch => (...args) => ipcRenderer.invoke(ch, ...args);

contextBridge.exposeInMainWorld('aero', {
  auth: { status: call('auth.status'), setClientId: call('auth.setClientId'), login: call('auth.login') },
  library: { sources: call('library.sources'), tracks: call('library.tracks'), search: call('library.search') },
  player: {
    play: call('player.play'), state: call('player.state'), queue: call('player.queue'), upNext: call('player.upNext'),
    toggle: call('player.toggle'), next: call('player.next'), previous: call('player.previous'), seek: call('player.seek'), volume: call('player.volume'),
  },
  bg: { get: call('bg.get'), pick: call('bg.pick'), remove: call('bg.remove') },
  lyrics: { get: call('lyrics.get') },
  win: { mini: call('win.mini'), main: call('win.main') },
  stats: { spotifyTop: call('stats.spotifyTop') },
});
