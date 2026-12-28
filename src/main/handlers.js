const { pathToFileURL } = require('node:url');
const { LIKED_SOURCE, searchSource, buildPlayRequest, toTrack } = require('./spotify/sources');
const { NoDeviceError } = require('./spotify/device');
const { AuthLostError, SpotifyError, RateLimitedError } = require('./spotify/client');
const { UnsupportedBackgroundError } = require('./backgrounds/store');

function buildHandlers({ settings, tokenStore, api, client, ensureDevice, bgStore, login, pickFile, fetchLyrics = async () => ({ kind: 'none', lines: [] }), windows = { showMini() {}, showMain() {} } }) {
  let meId = null;

  function wrap(fn) {
    return async (...args) => {
      try { return await fn(...args); } catch (e) {
        if (e instanceof NoDeviceError) return { error: 'NO_DEVICE', message: e.message };
        if (e instanceof AuthLostError) { tokenStore.clear(); meId = null; return { error: 'AUTH_LOST', message: e.message }; }
        if (e instanceof UnsupportedBackgroundError) return { error: 'UNSUPPORTED', message: e.message };
        if (e instanceof RateLimitedError) return { error: 'RATE_LIMITED', message: e.message };
        return { error: 'SPOTIFY', message: e.message || String(e) };
      }
    };
  }

  function mapPlayer(p) {
    if (!p || !p.item) return null;
    const track = toTrack(p.item);
    return { track, contextUri: p.context?.uri || null, isPlaying: !!p.is_playing, progressMs: p.progress_ms || 0, shuffle: !!p.shuffle_state, volume: p.device && p.device.supports_volume !== false && Number.isFinite(p.device.volume_percent) ? p.device.volume_percent : null, durationMs: p.item.duration_ms || track?.durationMs || 0 };
  }

  async function noDeviceOn404(fn) {
    try { return await fn(); } catch (e) {
      if (e instanceof SpotifyError && e.status === 404) throw new NoDeviceError();
      throw e;
    }
  }

  const toUrl = entry => (entry ? { type: entry.type, url: pathToFileURL(entry.file).href } : null);

  const h = {
    'auth.status': async () => {
      if (!settings.getClientId()) return 'needs-client-id';
      if (!tokenStore.load()) return 'needs-login';
      return 'ready';
    },
    'auth.setClientId': async id => { settings.setClientId(id); return true; },
    'auth.login': async () => { tokenStore.save(await login(settings.getClientId())); return true; },

    'library.sources': async () => {
      if (!meId) meId = (await api.getMe(client)).id;
      const [playlists, albums] = await Promise.all([api.getMyPlaylists(client, meId), api.getSavedAlbums(client)]);
      return [LIKED_SOURCE, ...playlists.filter(p => p.listable), ...albums, ...playlists.filter(p => !p.listable)];
    },
    'library.tracks': async (source, offset = 0) => api.listTracks(client, source, { offset }),
    'library.search': async (query, offset = 0) => api.listTracks(client, searchSource(query), { offset }),

    'player.play': async (source, track, loadedTracks = []) => {
      const deviceId = await ensureDevice();
      await api.play(client, deviceId, buildPlayRequest(source, track, loadedTracks));
      return true;
    },
    'player.state': async () => mapPlayer(await api.getPlayer(client)),
    'player.queue': async () => {
      try { return await api.getQueue(client); } catch (e) {
        if (!(e instanceof SpotifyError)) throw e;
        const now = mapPlayer(await api.getPlayer(client));
        const recent = await api.getRecentlyPlayed(client);
        return [now?.track, ...recent].filter(Boolean);
      }
    },
    // what really comes next, or nothing when Spotify does not say
    'player.upNext': async () => {
      try { return await api.getQueue(client); } catch (e) { if (!(e instanceof SpotifyError)) throw e; return []; }
    },
    'player.toggle': async () => {
      const p = await api.getPlayer(client);
      if (p?.is_playing) { await noDeviceOn404(() => api.pause(client)); return true; }
      try { await api.resume(client); } catch (e) {
        if (!(e instanceof SpotifyError) || e.status !== 404) throw e;
        await api.transfer(client, await ensureDevice(), true);
      }
      return true;
    },
    'player.next': async () => { await noDeviceOn404(() => api.next(client)); return true; },
    'player.previous': async () => { await noDeviceOn404(() => api.previous(client)); return true; },
    'player.seek': async ms => { await noDeviceOn404(() => api.seek(client, ms)); return true; },
    // Spotify refuses (403) when the device playing can't change its volume, or the account isn't Premium.
    'player.volume': async percent => {
      const v = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
      try { await noDeviceOn404(() => api.setVolume(client, v)); } catch (e) {
        if (e instanceof SpotifyError && e.status === 403) return { error: 'NO_VOLUME', message: 'Spotify won\'t let Retrofy change the volume on this device.' };
        throw e;
      }
      return true;
    },

    'lyrics.get': async track => fetchLyrics(track),
    'stats.spotifyTop': async range => {
      const r = { week: 'short_term', month: 'medium_term', all: 'long_term' }[range] || 'short_term';
      try { return await api.getTop(client, r, 5); } catch (e) {
        if (e && e.status === 403) return { error: 'NEEDS_PERMISSION', message: 'Retrofy needs permission to read your top songs.' };
        throw e;
      }
    },
    'win.mini': async () => { windows.showMini(); return true; },
    'win.main': async () => { windows.showMain(); return true; },

    'bg.get': async sourceId => toUrl(bgStore.get(sourceId)),
    'bg.pick': async sourceId => {
      const file = await pickFile();
      return file ? toUrl(bgStore.set(sourceId, file)) : null;
    },
    'bg.remove': async sourceId => { bgStore.remove(sourceId); return true; },
  };

  return Object.fromEntries(Object.entries(h).map(([k, fn]) => [k, wrap(fn)]));
}

module.exports = { buildHandlers };
