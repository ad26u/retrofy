export const THEMES = ['vinyls', 'y2k', 'aero', 'tokyo', 'ipod'];
export const THEME_NAMES = { vinyls: 'Vinyls', y2k: 'Y2K', aero: 'Aero', tokyo: 'Tokyo', ipod: 'iPod' };

export function nextTheme(name) {
  const i = THEMES.indexOf(name);
  return i < 0 ? THEMES[0] : THEMES[(i + 1) % THEMES.length];
}
