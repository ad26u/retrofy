import { describe, test, expect } from 'vitest';
const { chooseUserDataDir } = require('../../src/main/paths');
const path = require('node:path');

test('keeps using the old Aero Player data folder if it exists (login, settings, history stay)', () => {
  const dir = chooseUserDataDir({ appData: '/AS', exists: p => p === path.join('/AS', 'aero-player') });
  expect(dir).toBe(path.join('/AS', 'aero-player'));
});
test('fresh installs get a Retrofy folder', () => {
  expect(chooseUserDataDir({ appData: '/AS', exists: () => false })).toBe(path.join('/AS', 'Retrofy'));
});
