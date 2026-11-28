export const $ = id => document.getElementById(id);

export function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  const b = document.getElementById('bubbles');
  if (b) b.hidden = id === 'library';
}

export function aeroMessage({ title, body, actionLabel, onAction, secondaryLabel, onSecondary }) {
  const ov = $('overlay');
  ov.innerHTML = '';
  const d = document.createElement('div');
  d.className = 'dialog glass';
  const h = document.createElement('h3'); h.textContent = title;
  const p = document.createElement('p'); p.textContent = body || '';
  const row = document.createElement('div'); row.className = 'row';
  const mk = (label, fn) => {
    const b = document.createElement('div'); b.className = 'btn'; b.textContent = label;
    b.onclick = () => { ov.hidden = true; fn && fn(); };
    row.appendChild(b);
  };
  mk(actionLabel || 'OK', onAction);
  if (secondaryLabel) mk(secondaryLabel, onSecondary);
  d.append(h, p, row);
  ov.appendChild(d);
  ov.hidden = false;
}

export function bubbles(host, count = 14) {
  for (let i = 0; i < count; i++) {
    const b = document.createElement('div');
    const s = 20 + Math.random() * 70;
    b.className = 'bubble';
    Object.assign(b.style, { width: s + 'px', height: s + 'px', left: Math.random() * 100 + '%', animationDuration: 10 + Math.random() * 14 + 's', animationDelay: -Math.random() * 20 + 's' });
    host.appendChild(b);
  }
}

export const isErr = r => r && typeof r === 'object' && 'error' in r && typeof r.error === 'string';
