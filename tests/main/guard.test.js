const { guardWebContents } = require('../../src/main/guard');

test('blocks navigation and new windows', () => {
  const handlers = {}; let openHandler;
  const wc = { on: (ev, fn) => { handlers[ev] = fn; }, setWindowOpenHandler: fn => { openHandler = fn; } };
  guardWebContents(wc);
  let prevented = false;
  handlers['will-navigate']({ preventDefault: () => { prevented = true; } }, 'file:///Users/a/evil.html');
  expect(prevented).toBe(true);
  expect(openHandler({ url: 'https://x' })).toEqual({ action: 'deny' });
});
