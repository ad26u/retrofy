export const THEMES = ['aero', 'psp', 'xp', 'ipod', 'y2k'];
export const THEME_NAMES = { aero: 'Aero', psp: 'PSP', xp: 'XP', ipod: 'iPod', y2k: 'Y2K' };

export function nextTheme(name) {
  const i = THEMES.indexOf(name);
  return i < 0 ? THEMES[0] : THEMES[(i + 1) % THEMES.length];
}
