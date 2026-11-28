function guardWebContents(wc) {
  wc.on('will-navigate', e => e.preventDefault());
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
}

module.exports = { guardWebContents };
