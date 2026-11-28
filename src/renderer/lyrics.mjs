const GAP_MS = 3000;

export function currentLine(lines, posMs) {
  let i = -1;
  for (let k = 0; k < lines.length; k++) { if (lines[k].t <= posMs) i = k; else break; }
  return i;
}

const show = text => (text && text.trim() ? text : '♪');

export function lyricView(lyr, posMs) {
  const kind = lyr?.kind || 'loading';
  if (kind === 'loading') return { state: 'loading', prev: '', cur: '', next: '' };
  if (kind === 'instrumental') return { state: 'instrumental', prev: '', cur: '♪ Instrumental', next: '' };
  if (kind === 'none' || !lyr.lines?.length) return { state: 'none', prev: '', cur: 'No lyrics found', next: '' };
  const lines = lyr.lines;
  const i = currentLine(lines, posMs);
  const note = kind === 'plain' ? 'Not synced' : '';
  if (i < 0) {
    const intro = lines[0].t - posMs > GAP_MS || posMs < lines[0].t;
    return { state: kind, prev: '', cur: intro ? '♪ ♪ ♪' : show(lines[0].text), next: show(lines[0].text), note };
  }
  const cur = lines[i].text && lines[i].text.trim() ? lines[i].text : '♪ ♪ ♪';
  return { state: kind, prev: i > 0 ? show(lines[i - 1].text) : '', cur, next: i + 1 < lines.length ? show(lines[i + 1].text) : '', note, index: i };
}
