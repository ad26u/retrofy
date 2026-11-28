const SLIDE_MS = 1000;

export function playDisc(discEl, { top }) {
  discEl.classList.remove('out', 'spin');
  discEl.style.top = top + 'px';
  void discEl.offsetWidth;
  discEl.classList.add('out');
  const slid = new Promise(r => setTimeout(r, SLIDE_MS));
  slid.then(() => discEl.classList.add('spin'));
  return {
    slid,
    stop() {
      discEl.classList.remove('spin', 'out');
      return new Promise(r => setTimeout(r, 300));
    },
  };
}
