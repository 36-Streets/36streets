/* Makes MP4 videos in the browser, for every Export panel in Studio: H.264 from the browser's own encoder, wrapped by mp4-muxer.js. */
export const FPS = 30, LENGTHS = [[6, '6 sec'], [10, '10 sec'], [15, '15 sec']];
const setup = (width, height) => ({ codec: 'avc1.640028', width, height, bitrate: 12e6, framerate: FPS, avc: { format: 'avc' } });
export const canVideo = async () => { try { return !!(await VideoEncoder.isConfigSupported(setup(1080, 1920))).supported; } catch { return false; } };
const rest = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });   // lets the page breathe; timers crawl in a tab in the background

/* One video: add(canvas, i) for each frame in turn, then file(). close() when done, also after a problem. */
export async function recorder(w, h) {
  const { Muxer, ArrayBufferTarget } = await import('./mp4-muxer.js'); let bad = null;
  const mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: FPS }, fastStart: 'in-memory' });
  const enc = new VideoEncoder({ output: (chunk, meta) => mux.addVideoChunk(chunk, meta), error: e => { bad = e; } }); enc.configure(setup(w, h));
  return {
    async add(canvas, i) {
      if (bad) throw bad; const v = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      enc.encode(v, { keyFrame: i % (FPS * 2) === 0 }); v.close(); do await rest(); while (enc.encodeQueueSize > 4 && !bad);
    },
    async file() { await enc.flush(); if (bad) throw bad; mux.finalize(); return new Blob([mux.target.buffer], { type: 'video/mp4' }); },
    close() { if (enc.state !== 'closed') enc.close(); },
  };
}
