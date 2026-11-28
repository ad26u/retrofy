const { pickComputerDevice, ensureDevice, NoDeviceError } = require('../../../src/main/spotify/device');

const D = (id, type, name, extra = {}) => ({ id, type, name, is_restricted: false, ...extra });

test('picks hostname match over other Computer', () => {
  expect(pickComputerDevice([D('1', 'Computer', 'Other'), D('2', 'Computer', 'ahmad-pc')], 'AHMAD-PC').id).toBe('2');
});
test('falls back to first Computer, ignores Smartphone and restricted', () => {
  expect(pickComputerDevice([D('p', 'Smartphone', 'Phone'), D('r', 'Computer', 'x', { is_restricted: true }), D('c', 'Computer', 'y')], 'z').id).toBe('c');
  expect(pickComputerDevice([D('p', 'Smartphone', 'Phone')], 'z')).toBeNull();
});
test('ensureDevice calls launch once and resolves when device appears on 3rd poll', async () => {
  let polls = 0; let launches = 0;
  const id = await ensureDevice({
    getDevices: async () => (++polls >= 3 ? [D('c', 'Computer', 'h')] : []),
    hostname: 'h', launch: async () => { launches++; }, sleep: async () => {}, now: (() => { let t = 0; return () => (t += 100); })(),
  });
  expect(id).toBe('c'); expect(launches).toBe(1); expect(polls).toBe(3);
});
test('ensureDevice does not launch when device already present', async () => {
  let launches = 0;
  await ensureDevice({ getDevices: async () => [D('c', 'Computer', 'h')], hostname: 'h', launch: async () => { launches++; }, sleep: async () => {} });
  expect(launches).toBe(0);
});
test('ensureDevice throws NoDeviceError after timeout', async () => {
  let t = 0;
  await expect(ensureDevice({ getDevices: async () => [], hostname: 'h', launch: async () => {}, sleep: async ms => { t += ms; }, now: () => t, timeoutMs: 15000, pollMs: 1000 }))
    .rejects.toBeInstanceOf(NoDeviceError);
});

test('mac hostname matches Spotify computer name after normalizing', () => {
  expect(pickComputerDevice([D('pc', 'Computer', 'AHMAD-PC'), D('mac', 'Computer', "Ahmad's MacBook Neo")], 'Ahmads-MacBook-Neo.local').id).toBe('mac');
});
test('with several computers and no name match, picks none (so Spotify is launched here)', () => {
  expect(pickComputerDevice([D('pc', 'Computer', 'AHMAD-PC'), D('x', 'Computer', 'Other')], 'my-mac')).toBeNull();
});
test('alternate names (mac ComputerName) are also matched', () => {
  expect(pickComputerDevice([D('pc', 'Computer', 'AHMAD-PC'), D('mac', 'Computer', "Ahmad's MacBook Neo")], ['host-xyz', "Ahmad's MacBook Neo"]).id).toBe('mac');
});
