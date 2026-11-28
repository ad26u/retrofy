import { $ } from './ui.mjs';

const STEPS = ['Starting up…', 'Connecting to Spotify…', 'Loading your library…', 'Ready'];

export function createSplash() {
  let pct = 0;
  return {
    step(i) {
      pct = Math.max(pct, Math.round(((i + 1) / STEPS.length) * 100));
      $('splash-step').textContent = STEPS[Math.min(i, STEPS.length - 1)];
      $('splash-bar').style.width = pct + '%';
    },
    wait: ms => new Promise(r => setTimeout(r, ms)),
  };
}
