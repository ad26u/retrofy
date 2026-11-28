const { execFile } = require('node:child_process');

class NoDeviceError extends Error {
  constructor() { super("Spotify isn't open on this computer"); }
}

const norm = n => String(n || '').toLowerCase().replace(/\.local$/, '').replace(/[^a-z0-9]/g, '');

function pickComputerDevice(devices, names) {
  const pcs = (devices || []).filter(d => d.type === 'Computer' && !d.is_restricted && d.id);
  const wanted = (Array.isArray(names) ? names : [names]).map(norm).filter(Boolean);
  const match = pcs.find(d => wanted.includes(norm(d.name)));
  if (match) return match;
  return pcs.length === 1 ? pcs[0] : null;
}

function localComputerNames({ platform = process.platform, hostname }) {
  const names = [hostname];
  if (platform === 'darwin') {
    try { names.push(require('node:child_process').execFileSync('scutil', ['--get', 'ComputerName'], { encoding: 'utf8' }).trim()); } catch {}
  } else if (process.env.COMPUTERNAME) names.push(process.env.COMPUTERNAME);
  return names;
}

async function ensureDevice({ getDevices, hostname, launch, sleep, now = Date.now, timeoutMs = 15000, pollMs = 1000 }) {
  let dev = pickComputerDevice(await getDevices(), hostname);
  if (dev) return dev.id;
  await launch();
  const deadline = now() + timeoutMs;
  while (now() < deadline) {
    await sleep(pollMs);
    dev = pickComputerDevice(await getDevices(), hostname);
    if (dev) return dev.id;
  }
  throw new NoDeviceError();
}

function launchSpotify({ platform = process.platform, openExternal }) {
  if (platform === 'darwin') {
    return new Promise(resolve => execFile('open', ['-g', '-a', 'Spotify'], () => resolve()));
  }
  return Promise.resolve(openExternal('spotify:')).catch(() => {});
}

module.exports = { NoDeviceError, pickComputerDevice, ensureDevice, launchSpotify, localComputerNames };
