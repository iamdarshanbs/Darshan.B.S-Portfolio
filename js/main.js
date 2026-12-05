import { initWorld } from './world.js';
import { initPath } from './path.js';
import { initPost } from './post.js';
import { initParticles } from './particles.js';
import { initPhotoCloud } from './photoCloud.js';
import { initGlassCards } from './glassCards.js';
import { initSculpture } from './sculpture.js';
import { initBackgroundModels } from './backgroundModels.js';
import { initAudio } from './audio.js';
import { initUI } from './ui.js';

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const TIER_KEY = 'darshan_immersive_tier';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function getInitialTier() {
  if (window.innerWidth < 768) return 'low';
  try {
    const saved = sessionStorage.getItem(TIER_KEY);
    if (saved === 'high' || saved === 'medium' || saved === 'low') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'high';
}

function getSceneName(p, introActive) {
  if (introActive) return '0 Intro';
  if (p < 0.12) return '1 Hero';
  if (p < 0.28) return '2 About';
  if (p < 0.55) return '3 Projects';
  if (p < 0.78) return '4 Lab';
  if (p < 0.9) return '5 Journey';
  return '6 Contact';
}

function bootstrap() {
  const reducedMotion = REDUCED_MOTION.matches;
  const audio = initAudio({ reducedMotion });

  if (reducedMotion) {
    initUI({ lenis: null, audio, path: null, reducedMotion: true });
    return;
  }

  let tier = getInitialTier();
  const world = initWorld({ tier });
  if (!world) {
    // WebGL failed -> static styled fallback page
    initUI({ lenis: null, audio, path: null, reducedMotion: true });
    return;
  }

  document.body.classList.add('has-webgl');

  const path = initPath({ world });
  const post = initPost({ world, tier });
  const particles = initParticles({ world, tier });
  const photoCloud = initPhotoCloud({ world, tier });
  const glassCards = initGlassCards({ world, tier });
  const sculpture = initSculpture({ world, tier });
  const backgroundModels = initBackgroundModels({ world, tier });

  const hasLenis = typeof window.Lenis !== 'undefined';
  const lenis = hasLenis
    ? new window.Lenis({
        lerp: 0.08,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.5,
        smoothWheel: true,
      })
    : null;

  const ui = initUI({ lenis, audio, path, world, particles, photoCloud, glassCards, sculpture, reducedMotion: false });

  // ?debug=1 overlay (p, fps, tier, current scene)
  const isDebug = new URLSearchParams(window.location.search).get('debug') === '1';
  let debugEl = null;
  if (isDebug) {
    debugEl = document.createElement('aside');
    debugEl.className = 'debug-overlay';
    debugEl.id = 'debug-overlay';
    document.body.appendChild(debugEl);
  }

  // 1.5s FPS Probe to calibrate quality tier cleanly
  let probeFrames = 0;
  let probeElapsed = 0;
  let probeDone = window.innerWidth < 768;

  let smoothedP = 0;
  let prevRawP = 0;
  let introClock = 0;
  let introFinished = false;

  try {
    introFinished = sessionStorage.getItem('darshan_imm_intro') === '1';
  } catch {
    introFinished = false;
  }

  const finishIntro = () => {
    if (introFinished) return;
    introFinished = true;
    try {
      sessionStorage.setItem('darshan_imm_intro', '1');
    } catch {
      // Ignore storage errors
    }
  };

  if (ui.skipBtn) {
    ui.skipBtn.hidden = introFinished;
    ui.skipBtn.addEventListener('click', () => {
      finishIntro();
      ui.skipBtn.hidden = true;
    });
  }

  let lastTime = performance.now();

  // Single requestAnimationFrame loop driven by gsap.ticker
  const renderTick = (timeSec) => {
    if (document.hidden) return;

    const nowMs = timeSec * 1000;
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
    lastTime = nowMs;

    if (lenis) lenis.raf(nowMs);

    const scroll = lenis ? lenis.scroll : window.scrollY || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const rawP = clamp(scroll / maxScroll, 0, 1);

    // Finish intro on first scroll or after 3.2s (movie title reveal + rocket launch)
    if (!introFinished && ui.hasEntered()) {
      introClock += dt;
      if (rawP > 0.005 || introClock >= 3.2) {
        finishIntro();
        if (ui.skipBtn) ui.skipBtn.hidden = true;
      }
    }

    // Damped spring smoothing on p
    smoothedP += (rawP - smoothedP) * Math.min(1, dt * 12);
    const velocity = Math.abs(rawP - prevRawP) / dt;
    prevRawP = rawP;

    const trans = path.transition(smoothedP);

    // 1.5s FPS probe
    if (!probeDone) {
      probeFrames++;
      probeElapsed += dt;
      if (probeElapsed >= 1.5) {
        probeDone = true;
        const avgFps = probeFrames / probeElapsed;
        if (avgFps < 45) {
          tier = tier === 'high' ? 'medium' : 'low';
          try {
            sessionStorage.setItem(TIER_KEY, tier);
          } catch {
            // Ignore
          }
          world.setTier(tier);
          post.setTier(tier);
          particles.setTier(tier);
          backgroundModels.setTier(tier);
        }
      }
    }

    // Update all scenes as pure functions of p
    const introP = introFinished ? 1 : clamp(introClock / 3.2, 0, 1);
    world.update(smoothedP, introFinished, introP, dt);
    path.updateCamera(world.camera, smoothedP, introFinished, introClock, ui.getPointer());
    particles.update(smoothedP, introFinished, introP, dt, ui.getPointer());
    photoCloud.update(smoothedP, dt, ui.getPointerWorld());
    glassCards.update(smoothedP, world.camera, dt, ui.getPointer());
    sculpture.update(smoothedP, dt);
    backgroundModels.update(smoothedP, introFinished, dt, timeSec, world.camera, ui.getPointer());
    ui.update(smoothedP, introFinished, introP);
    audio.update(smoothedP, trans, velocity);

    post.render({
      p: smoothedP,
      trans,
      velocity,
      focusDepth: glassCards.getNearestDepth(world.camera),
      introFinished,
      introP,
      timeSec,
    });

    if (debugEl) {
      const fps = Math.round(1 / dt);
      debugEl.textContent =
        `p: ${smoothedP.toFixed(4)} | fps: ${fps}\n` +
        `tier: ${tier} | scene: ${getSceneName(smoothedP, !introFinished)}`;
    }
  };

  if (typeof window.gsap !== 'undefined') {
    window.gsap.ticker.lagSmoothing(0);
    window.gsap.ticker.add((time) => renderTick(time));
  } else {
    const fallbackRaf = (now) => {
      renderTick(now / 1000);
      requestAnimationFrame(fallbackRaf);
    };
    requestAnimationFrame(fallbackRaf);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
