const STORAGE_KEY = 'darshan_immersive_audio';

function createNoiseBuffer(ctx, seconds = 3) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function initAudio({ reducedMotion }) {
  let volume = 0.3; // Default 30%
  let muted = true;

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved.volume === 'number') {
      volume = Math.min(1, Math.max(0, saved.volume));
    }
  } catch {
    // Ignore storage errors
  }

  let ctx = null;
  let noiseBuf = null;
  let masterGain = null;
  let ambientFilter = null;
  let labHumGain = null;
  let unlocked = false;
  let lastTransTrigger = 0;

  const savePrefs = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ volume, muted }));
    } catch {
      // Ignore storage errors
    }
  };

  const buildGraph = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    noiseBuf = createNoiseBuffer(ctx, 3);

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : volume;
    masterGain.connect(ctx.destination);

    // Ambient: two detuned oscillators through low-pass filter + soft noise bed
    ambientFilter = ctx.createBiquadFilter();
    ambientFilter.type = 'lowpass';
    ambientFilter.frequency.value = 380;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.08;
    ambientFilter.connect(padGain).connect(masterGain);

    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.value = 110; // A2
    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 110.8; // Slight warm detune
    oscA.connect(ambientFilter);
    oscB.connect(ambientFilter);
    oscA.start();
    oscB.start();

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.035;
    noiseSrc.connect(noiseGain).connect(ambientFilter);
    noiseSrc.start();

    // Lab hum rising while sculpture morphs (0.55..0.78)
    const labOsc = ctx.createOscillator();
    labOsc.type = 'sine';
    labOsc.frequency.value = 68;
    labHumGain = ctx.createGain();
    labHumGain.gain.value = 0;
    labOsc.connect(labHumGain).connect(masterGain);
    labOsc.start();

    return true;
  };

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (!muted) ctx.resume().catch(() => {});
  });

  const ensureUnlocked = () => {
    if (reducedMotion) return;
    if (!ctx) buildGraph();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    unlocked = true;
  };

  const playTransitionWhoosh = () => {
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(220, now);
    f.frequency.exponentialRampToValueAtTime(1600, now + 0.45);
    f.frequency.exponentialRampToValueAtTime(340, now + 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    src.connect(f).connect(g).connect(masterGain);
    src.start(now);
    src.stop(now + 0.62);
  };

  const playHoverTick = () => {
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g).connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  };

  const playDecodeCrackle = () => {
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 3200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.018, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    src.connect(f).connect(g).connect(masterGain);
    src.start(now);
    src.stop(now + 0.035);
  };

  return {
    unlock: (withSound) => {
      muted = !withSound;
      if (withSound) {
        ensureUnlocked();
        if (masterGain && ctx) masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.2);
      }
      savePrefs();
    },
    toggleMute: () => {
      if (reducedMotion) return;
      muted = !muted;
      if (!muted) ensureUnlocked();
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.15);
      savePrefs();
    },
    setVolume: (v) => {
      volume = Math.min(1, Math.max(0, v));
      if (volume > 0 && muted && !reducedMotion) {
        muted = false;
        ensureUnlocked();
      }
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.1);
      savePrefs();
    },
    getState: () => ({ muted, volume, unlocked }),
    playHoverTick,
    playDecodeCrackle,
    update: (p, trans, velocity) => {
      if (!ctx || !unlocked || muted) return;
      const now = ctx.currentTime;

      // Ambient filter brightness follows p + scroll velocity
      if (ambientFilter) {
        ambientFilter.frequency.setTargetAtTime(320 + p * 980 + Math.min(600, velocity * 400), now, 0.25);
      }

      // Lab hum rises while sculpture morphs (0.55..0.78)
      if (labHumGain) {
        const inLab = p >= 0.55 && p <= 0.78 ? Math.sin(((p - 0.55) / 0.23) * Math.PI) : 0;
        labHumGain.gain.setTargetAtTime(inLab * 0.11, now, 0.2);
      }

      // Scene transition whoosh
      if (trans > 0.55 && performance.now() - lastTransTrigger > 750) {
        lastTransTrigger = performance.now();
        playTransitionWhoosh();
      }
    },
  };
}
