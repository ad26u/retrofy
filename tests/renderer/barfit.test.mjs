import fs from 'node:fs';
test('top bar fits: playlist picker and search shrink so the buttons stay on screen', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/\.taskbar \.aero-select\{[^}]*flex:0 1 \d+px[^}]*min-width:\d+px/);
  expect(css).toMatch(/\.taskbar \.search\{[^}]*flex:0 1 \d+px[^}]*min-width:\d+px/);
});
