// Frames worked out ahead, shown exactly when they are wanted. A clip is a VP9 film whose picture any moment can be asked
// for: the arm at any angle, a song at any point on its way. Frames come from the graphics card's own film reader.
export function readIvf(buf) {
  const d = new DataView(buf), out = [];
  if (buf.byteLength < 32 || d.getUint32(0) !== 0x444b4946) throw new Error('clip: not an IVF file');
  let at = d.getUint16(6, true); const w = d.getUint16(12, true), h = d.getUint16(14, true);
  while (at + 12 <= buf.byteLength) { const n = d.getUint32(at, true); at += 12; if (at + n > buf.byteLength) break; out.push(new Uint8Array(buf, at, n)); at += n; }
  return { w, h, frames: out };
}
// Which frames to hand to the reader so that `want` comes out, when `fed` was the last one handed in.
export function feedPlan(want, fed, gop, total, ahead = 0) {
  want = Math.max(0, Math.min(total - 1, want)); const key = want - want % gop, to = Math.min(total - 1, want + ahead);
  if (fed >= want && fed <= to) return fed < to ? [fed + 1, to] : null;
  const from = fed < want && fed >= key ? fed + 1 : key;
  return [from, to];
}
export function createClip(buf, { gop = 30, ahead = 0, Decoder = globalThis.VideoDecoder, Chunk = globalThis.EncodedVideoChunk, onFrame = () => {} } = {}) {
  const film = readIvf(buf), total = film.frames.length; let fed = -1, want = -1, have = null, haveI = -1, early = [], dead = !Decoder, dec = null;
  function start() {
    dec = new Decoder({ output: take, error: e => { console.warn('[clip]', e.message); dead = true; } });
    dec.configure({ codec: 'vp09.00.51.08', codedWidth: film.w, codedHeight: film.h, optimizeForLatency: true, colorSpace: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false } });
  }
  function show(f, i) { have?.close(); have = f; haveI = i; onFrame(i); }
  function take(f) {
    const i = f.timestamp;
    if (i > want) { if (early.length < 4 && ahead) early.push([i, f]); else f.close(); return; }
    if (i === want || Math.abs(i - want) <= Math.abs(haveI - want) || haveI < 0) show(f, i); else f.close();
  }
  return {
    total, w: film.w, h: film.h,
    get dead() { return dead; }, get index() { return haveI; }, get frame() { return have; },
    // ask for a frame; it is there a moment later (index says which one is there now)
    seek(i) {
      i = Math.max(0, Math.min(total - 1, Math.round(i))); if (dead || (i === want && fed >= i)) return; const back = i < want; want = i;
      try {
        if (!dec) start();
        if (back) { early.forEach(([, f]) => f.close()); early = []; }
        while (early.length && early[0][0] <= want) { const [k, f] = early.shift(); show(f, k); }
        const p = feedPlan(want, back ? total : fed, gop, total, ahead);
        if (p) { for (let k = p[0]; k <= p[1]; k++) dec.decode(new Chunk({ type: k % gop ? 'delta' : 'key', timestamp: k, data: film.frames[k] })); fed = p[1]; }
      } catch (e) { console.warn('[clip]', e.message); dead = true; }
    },
    close() { dead = true; have?.close(); have = null; early.forEach(([, f]) => f.close()); early = []; try { dec?.close(); } catch { /* already closed */ } },
  };
}
