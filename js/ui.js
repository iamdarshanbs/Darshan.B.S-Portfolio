const GLITCH_CHARS = '01#%&/*+<>';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function deterministicGlyph(index, progress) {
  const seed = Math.abs(Math.sin(index * 12.9898 + Math.floor(progress * 60) * 78.233));
  return GLITCH_CHARS[Math.floor(seed * GLITCH_CHARS.length) % GLITCH_CHARS.length];
}

function decodeElementText(el, progress) {
  if (!el) return false;
  const full = el.dataset.decode || '';
  if (!full) return false;

  const t = clamp(progress, 0, 1);
  if (t >= 1) {
    if (el.textContent !== full) el.textContent = full;
    el.classList.remove('is-glitching');
    return false;
  }

  const resolved = Math.floor(full.length * t);
  let out = full.slice(0, resolved);
  const scrambleLen = Math.min(4, full.length - resolved);
  for (let i = 0; i < scrambleLen; i++) {
    out += full[resolved + i] === ' ' ? ' ' : deterministicGlyph(resolved + i, t);
  }
  el.textContent = out;
  el.classList.add('is-glitching');
  return t > 0.02 && t < 0.98;
}

export function initUI({ lenis, audio, world, reducedMotion }) {
  const movieIntro = document.getElementById('movie-intro');
  const movieKicker = document.getElementById('movie-kicker');
  const movieName = document.getElementById('movie-title-name');
  const movieSub = document.getElementById('movie-title-sub');
  const movieFlare = document.getElementById('movie-flare');
  const barTop = movieIntro?.querySelector('.letterbox-top');
  const barBottom = movieIntro?.querySelector('.letterbox-bottom');
  const skipBtn = document.getElementById('skip-intro-btn');

  const askBtn = document.getElementById('ask-me-btn');
  const askPanel = document.getElementById('ask-me-panel');
  const soundBtn = document.getElementById('sound-toggle-btn');
  const volumeSlider = document.getElementById('sound-volume');
  const progressFill = document.getElementById('progress-fill');
  const ticks = Array.from(document.querySelectorAll('.tick-dot'));
  const pillBtns = Array.from(document.querySelectorAll('.pill-nav-btn'));

  const heroSec = document.getElementById('scene-hero-ui');
  const aboutSec = document.getElementById('scene-about-ui');
  const projSec = document.getElementById('scene-projects-ui');
  const labSec = document.getElementById('scene-lab-ui');
  const journeySec = document.getElementById('scene-journey-ui');
  const contactSec = document.getElementById('scene-contact-ui');

  const heroDecodeEl = document.getElementById('hero-title-decode');
  const aboutDecodeEl = document.getElementById('about-summary-decode');
  const cardTitleEls = Array.from(document.querySelectorAll('.card-title[data-decode]'));

  if (reducedMotion) {
    if (movieIntro) movieIntro.hidden = true;
    return {
      skipBtn,
      hasEntered: () => true,
      getPointer: () => ({ x: 0, y: 0 }),
      getPointerWorld: () => ({ x: 99, y: 99, z: 99 }),
      update: () => {},
    };
  }

  if (askBtn && askPanel) {
    askBtn.addEventListener('click', () => {
      askPanel.hidden = !askPanel.hidden;
      if (audio) audio.playHoverTick();
    });
  }

  document.querySelectorAll('[data-jump-p]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetP = Number(btn.dataset.jumpP || 0);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (audio) audio.playHoverTick();
      if (lenis) lenis.scrollTo(targetP * maxScroll, { duration: 1.6 });
      else window.scrollTo(0, targetP * maxScroll);
    });
  });

  // Hover sounds on interactive elements
  document.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      if (audio) audio.playHoverTick();
    });
  });

  // Sound HUD
  const syncSoundUI = () => {
    if (!audio) return;
    const st = audio.getState();
    if (soundBtn) {
      soundBtn.textContent = st.muted ? 'Muted' : 'Sound On';
      soundBtn.setAttribute('aria-pressed', String(!st.muted));
    }
    if (volumeSlider) {
      volumeSlider.value = String(Math.round(st.volume * 100));
    }
  };

  if (soundBtn && audio) {
    soundBtn.addEventListener('click', () => {
      audio.toggleMute();
      syncSoundUI();
    });
  }

  if (volumeSlider && audio) {
    volumeSlider.addEventListener('input', () => {
      audio.setVolume(Number(volumeSlider.value) / 100);
      syncSoundUI();
    });
  }
  syncSoundUI();

  // Custom Cursor & 24-position Faint Trail (pointer: fine only)
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const cursorEl = document.getElementById('custom-cursor');
  const trailCanvas = document.getElementById('cursor-trail');
  const trailCtx = trailCanvas ? trailCanvas.getContext('2d') : null;
  const trailPts = [];
  const pointer = { x: 0, y: 0, px: window.innerWidth / 2, py: window.innerHeight / 2 };
  const pointerWorld = { x: 99, y: 99, z: 99 };

  if (trailCanvas) {
    const resizeTrail = () => {
      trailCanvas.width = window.innerWidth;
      trailCanvas.height = window.innerHeight;
    };
    resizeTrail();
    window.addEventListener('resize', resizeTrail);
  }

  if (finePointer) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointer.px = e.clientX;
        pointer.py = e.clientY;
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

        if (cursorEl) {
          cursorEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
          const interactive = e.target.closest('a, button, input');
          cursorEl.classList.toggle('is-hover', Boolean(interactive));
        }

        trailPts.push({ x: e.clientX, y: e.clientY });
        if (trailPts.length > 24) trailPts.shift();

        // Project cursor to portrait plane z = -2.2 for uMouse repulsion
        if (world) {
          const vec = new world.THREE.Vector3(pointer.x, pointer.y, 0.5).unproject(world.camera);
          const dir = vec.sub(world.camera.position).normalize();
          const dist = (-2.2 - world.camera.position.z) / dir.z;
          const hit = world.camera.position.clone().add(dir.multiplyScalar(dist));
          pointerWorld.x = hit.x;
          pointerWorld.y = hit.y;
          pointerWorld.z = hit.z;
        }
      },
      { passive: true }
    );
  }

  let lastDecodeNoise = 0;

  const update = (p, introFinished, introP = 1) => {
    // Movie title reveal + Rocket upward portfolio launch
    if (movieIntro) {
      movieIntro.hidden = introFinished;
      if (!introFinished) {
        const nameIn = clamp(introP / 0.35, 0, 1);
        const easeOut = 1 - Math.pow(1 - nameIn, 3);
        if (movieKicker) {
          movieKicker.style.opacity = String(clamp(introP / 0.2, 0, 1));
        }
        if (movieName) {
          movieName.style.opacity = String(easeOut);
          movieName.style.transform = `scale(${(1.22 - 0.22 * easeOut).toFixed(3)})`;
          movieName.style.filter = `blur(${((1 - easeOut) * 14).toFixed(1)}px)`;
          const sweepP = clamp((introP - 0.25) / 0.35, 0, 1);
          movieName.style.setProperty('--sweep-pos', `${(-120 + sweepP * 280).toFixed(1)}%`);
          movieName.style.setProperty('--sweep-opacity', sweepP > 0 && sweepP < 1 ? '0.9' : '0');
        }
        if (movieSub) {
          movieSub.style.opacity = String(clamp((introP - 0.32) / 0.22, 0, 1));
        }
        if (movieFlare) {
          const flareP = clamp((introP - 0.1) / 0.5, 0, 1);
          movieFlare.style.left = `${(-35 + flareP * 140).toFixed(1)}%`;
          movieFlare.style.opacity = String(Math.sin(flareP * Math.PI) * 0.9);
        }
        // During rocket blast (0.55..1.0), retract letterbox bars & rise title upward
        const rocketT = clamp((introP - 0.55) / 0.45, 0, 1);
        if (barTop) barTop.style.transform = `translateY(${(-rocketT * 105).toFixed(1)}%)`;
        if (barBottom) barBottom.style.transform = `translateY(${(rocketT * 105).toFixed(1)}%)`;
        movieIntro.style.opacity = String(1 - rocketT);
      }
    }

    // Portfolio Hero rises from below (100vh -> 0) riding the rocket launch (introP 0.55..1.0)
    if (heroSec) {
      const launching = !introFinished && introP >= 0.55;
      const showHero = launching || (introFinished && p < 0.13);
      heroSec.hidden = !showHero;
      if (launching) {
        const lift = clamp((introP - 0.55) / 0.45, 0, 1);
        const easeLift = 1 - Math.pow(1 - lift, 3);
        heroSec.style.transform = `translateY(${((1 - easeLift) * 100).toFixed(1)}vh)`;
        heroSec.style.opacity = String(clamp(lift * 1.4, 0, 1));
      } else if (showHero) {
        heroSec.style.transform = 'translateY(0px)';
        heroSec.style.opacity = '1';
      }
    }

    if (progressFill) {
      progressFill.style.transform = `scaleY(${clamp(p, 0, 1).toFixed(4)})`;
    }

    // Active tick & nav highlight
    let activeTick = 0;
    if (introFinished) {
      if (p < 0.12) activeTick = 1;
      else if (p < 0.28) activeTick = 2;
      else if (p < 0.55) activeTick = 3;
      else if (p < 0.78) activeTick = 4;
      else if (p < 0.9) activeTick = 5;
      else activeTick = 6;
    }
    ticks.forEach((t, i) => t.classList.toggle('is-active', i === activeTick));
    pillBtns.forEach((b) => {
      const jp = Number(b.dataset.jumpP || 0);
      b.classList.toggle('is-active', Math.abs(jp - p) < 0.11);
    });

    // Scene HTML overlay visibility driven purely by p
    if (aboutSec) aboutSec.hidden = !introFinished || p < 0.11 || p >= 0.29;
    if (projSec) projSec.hidden = !introFinished || p < 0.25 || p >= 0.58;
    if (labSec) labSec.hidden = !introFinished || p < 0.54 || p >= 0.79;
    if (journeySec) journeySec.hidden = !introFinished || p < 0.77 || p >= 0.91;
    if (contactSec) contactSec.hidden = !introFinished || p < 0.89;

    // Pure scroll-driven glitch text decoding
    let decodingActive = false;
    if (introFinished && p < 0.12) {
      decodingActive = decodeElementText(heroDecodeEl, clamp(p / 0.06, 0, 1)) || decodingActive;
    }
    if (introFinished && p >= 0.12 && p < 0.28) {
      decodingActive = decodeElementText(aboutDecodeEl, clamp((p - 0.13) / 0.11, 0, 1)) || decodingActive;
    }
    if (introFinished && p >= 0.28 && p < 0.55) {
      cardTitleEls.forEach((el, idx) => {
        const start = 0.28 + idx * 0.055;
        decodingActive = decodeElementText(el, clamp((p - start) / 0.06, 0, 1)) || decodingActive;
      });
    }

    if (decodingActive && audio && performance.now() - lastDecodeNoise > 90) {
      lastDecodeNoise = performance.now();
      audio.playDecodeCrackle();
    }

    // Draw faint cursor trail
    if (trailCtx && finePointer) {
      trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
      for (let i = 1; i < trailPts.length; i++) {
        const alpha = (i / trailPts.length) * 0.35;
        trailCtx.beginPath();
        trailCtx.moveTo(trailPts[i - 1].x, trailPts[i - 1].y);
        trailCtx.lineTo(trailPts[i].x, trailPts[i].y);
        trailCtx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
        trailCtx.lineWidth = 1.5;
        trailCtx.stroke();
      }
      if (trailPts.length > 0 && Math.random() > 0.6) trailPts.shift();
    }
  };

  return {
    skipBtn,
    hasEntered: () => true,
    getPointer: () => pointer,
    getPointerWorld: () => pointerWorld,
    update,
  };
}
