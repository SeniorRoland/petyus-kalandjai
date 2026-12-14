// Injected before the page's scripts (page.addInitScript): the AudioContext becomes an OfflineAudioContext whose `currentTime`
// follows the page's (faked, Playwright-controlled) clock. Every sound is scheduled at its moment; at the end the whole track
// is rendered offline (music.html: the promo video's music, edit.js).
(() => {
  const RATE = 48000, MAX_S = Number(window.__PROMO_AUDIO_S || 150);
  const Real = window.OfflineAudioContext;
  class PromoAudioContext {
    constructor() {
      const off = new Real(2, Math.ceil(RATE * MAX_S), RATE), epoch = performance.now();
      window.__promoAudio = { off, epoch };
      return new Proxy(off, {
        get(t, p) {
          if (p === 'currentTime') return Math.max(0, (performance.now() - epoch) / 1000);
          if (p === 'state') return 'running';
          if (p === 'resume' || p === 'suspend' || p === 'close') return () => Promise.resolve();
          const v = Reflect.get(t, p, t);
          return typeof v === 'function' ? v.bind(t) : v;
        },
        set(t, p, v) { t[p] = v; return true; },
      });
    }
  }
  window.AudioContext = PromoAudioContext; window.webkitAudioContext = PromoAudioContext;
  // the game unplugs the nodes of sounds that are over (setTimeout) – but the offline track is rendered only at the end, so an
  // unplugged song would be silent all along: here nothing is unplugged (a finished sound is silent anyway)
  AudioNode.prototype.disconnect = function () {};
  // the track from `from` s to `to` s (since the context was made), as 16-bit stereo PCM, base64
  window.__promoRenderAudio = async (from, to) => {
    const A = window.__promoAudio; if (!A) return null;
    const buf = await A.off.startRendering();
    const i0 = Math.max(0, Math.floor(from * RATE)), i1 = Math.min(buf.length, Math.floor(to * RATE)), n = i1 - i0;
    const L = buf.getChannelData(0), R = buf.getChannelData(1), pcm = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, L[i0 + i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, R[i0 + i])) * 32767; }
    const u8 = new Uint8Array(pcm.buffer); let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  };
})();
