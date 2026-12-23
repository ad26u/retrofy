const MESSAGES = { loading: '', instrumental: '♪ Instrumental', none: 'No lyrics found' };

export function renderLyricsList(root, lyr) {
  const list = root.querySelector('#lyr-list');
  const msg = root.querySelector('#lyr-msg');
  const kind = lyr?.kind || 'loading';
  list.innerHTML = '';
  list.style.transform = 'translateY(0)';
  root.dataset.state = kind;
  const lines = lyr?.lines || [];
  if (kind in MESSAGES || !lines.length) {
    msg.textContent = MESSAGES[kind] ?? MESSAGES.none;
    return;
  }
  msg.textContent = '';
  const frag = document.createDocumentFragment();
  lines.forEach((l, i) => {
    const d = document.createElement('div');
    d.className = 'ln';
    d.dataset.i = i;
    d.dir = 'auto';                                    // Arabic runs right to left, whatever the line before did
    const t = document.createElement('span'); t.className = 'tx';
    t.textContent = l.text && l.text.trim() ? l.text : '♪ ♪ ♪';
    d.appendChild(t);
    frag.appendChild(d);
  });
  list.appendChild(frag);
}

// How long a line takes to sing: until the next one, but a short line before a long break doesn't crawl along.
export function singMs(lines, i) {
  const l = lines[i]; if (!l) return 0;
  const gap = i + 1 < lines.length ? lines[i + 1].t - l.t : Infinity;
  return Math.max(500, Math.min(gap, 900 + (l.text || '').length * 105));
}

// into: how far into the line the song already is; ms: how long the line lasts (its words fill in over that time)
export function markLyrics(root, index, { ms = 0, into = 0 } = {}) {
  const list = root.querySelector('#lyr-list');
  const lines = list.children;
  for (let k = 0; k < lines.length; k++) {
    const d = Math.abs(k - index);
    const c = lines[k].classList;
    c.toggle('cur', d === 0);
    c.toggle('d1', d === 1);
    c.toggle('d2', d === 2);
    c.toggle('past', k < index);
  }
  const cur = lines[Math.max(0, index)];
  if (!cur) return;
  cur.style.setProperty('--ms', `${Math.round(ms)}ms`); cur.style.setProperty('--into', `${-Math.round(Math.max(0, into))}ms`);
  const target = (list.parentElement || root).clientHeight * 0.46 - (cur.offsetTop + cur.offsetHeight / 2);
  list.style.transform = `translateY(${Math.round(target)}px)`;
}
