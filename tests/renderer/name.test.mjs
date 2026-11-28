import fs from 'node:fs';
test('the app is called Retrofy everywhere you can see it', () => {
  const html = fs.readFileSync('src/renderer/index.html', 'utf8');
  expect(html).not.toMatch(/Aero Player/);
  expect(html).toMatch(/<title>Retrofy<\/title>/);
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  expect(pkg.productName).toBe('Retrofy');
  const yml = fs.readFileSync('electron-builder.yml', 'utf8');
  expect(yml).toMatch(/productName: Retrofy/);
  expect(yml).toMatch(/appId: com\.ahmad\.retrofy/);
  expect(fs.readFileSync('src/main/main.js', 'utf8')).not.toMatch(/Aero Player/);
});
