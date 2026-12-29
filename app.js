export function createBirthdayState(totalGifts = 6) {
  let envelopeOpened = false;
  let couponActivated = false;
  let candleBlown = false;
  const unwrappedGifts = new Set();

  return {
    openEnvelope() {
      if (envelopeOpened) return false;
      envelopeOpened = true;
      return true;
    },
    isEnvelopeOpened() {
      return envelopeOpened;
    },
    unwrapGift(giftId) {
      const key = String(giftId);
      const changed = !unwrappedGifts.has(key);
      if (changed) {
        unwrappedGifts.add(key);
      }
      const count = unwrappedGifts.size;
      return {
        changed,
        count,
        allUnlocked: count >= totalGifts,
      };
    },
    activateCoupon() {
      if (couponActivated) return false;
      couponActivated = true;
      return true;
    },
    isCouponActivated() {
      return couponActivated;
    },
    blowCandle() {
      if (candleBlown) return false;
      candleBlown = true;
      return true;
    },
    relightCandle() {
      if (!candleBlown) return false;
      candleBlown = false;
      return true;
    },
    isCandleBlown() {
      return candleBlown;
    },
  };
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function initSnowCanvas(canvas) {
  if (!canvas || prefersReducedMotion()) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let rafId = null;

  const MAX_FLAKES = 52;
  const flakes = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeFlake(randomY = false) {
    const isGold = Math.random() < 0.16;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12,
      r: isGold ? 1.3 + Math.random() * 1.6 : 1.1 + Math.random() * 2.5,
      vy: 0.28 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.28,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.012,
      alpha: isGold ? 0.35 + Math.random() * 0.4 : 0.22 + Math.random() * 0.48,
      isGold,
    };
  }

  resize();
  const count = width < 480 ? 38 : MAX_FLAKES;
  for (let i = 0; i < count; i++) {
    flakes.push(makeFlake(true));
  }

  function draw() {
    if (document.hidden) {
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);

    for (const f of flakes) {
      f.swayPhase += f.swaySpeed;
      f.x += f.vx + Math.sin(f.swayPhase) * 0.24;
      f.y += f.vy;

      if (f.y > height + 10) {
        Object.assign(f, makeFlake(false));
      }
      if (f.x < -12) f.x = width + 10;
      if (f.x > width + 12) f.x = -10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = f.isGold
        ? `rgba(245, 207, 135, ${f.alpha})`
        : `rgba(248, 245, 240, ${f.alpha})`;
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(draw);
  }

  function start() {
    if (!rafId && !document.hidden) {
      rafId = window.requestAnimationFrame(draw);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) start();
  });

  start();
}

function initConfettiEngine(canvas) {
  if (!canvas) {
    return {
      burstAt() {},
      grandCelebration() {},
    };
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      burstAt() {},
      grandCelebration() {},
    };
  }

  let width = 0;
  let height = 0;
  let rafId = null;
  const particles = [];
  const palette = ['#F5CF87', '#FFE8B6', '#C4384B', '#F8F5F0', '#E88B97'];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  function animate() {
    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= 1;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      p.vy += p.gravity;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;

      const opacity = Math.min(1, p.life / 24);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = window.requestAnimationFrame(animate);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, width, height);
    }
  }

  function ensureRunning() {
    if (!rafId) {
      rafId = window.requestAnimationFrame(animate);
    }
  }

  function burstAt(x, y, count = 28) {
    if (prefersReducedMotion()) return;
    const cap = Math.min(count, 75);
    for (let i = 0; i < cap; i++) {
      const angle = (Math.PI * 2 * i) / cap + (Math.random() - 0.5) * 0.35;
      const speed = 2.1 + Math.random() * 4.8;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        gravity: 0.1 + Math.random() * 0.05,
        size: 4 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: Math.random() < 0.45 ? 'circle' : 'rect',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        life: 52 + Math.floor(Math.random() * 34),
      });
    }
    ensureRunning();
  }

  function grandCelebration() {
    if (prefersReducedMotion()) return;
    burstAt(width * 0.5, height * 0.46, 56);
    window.setTimeout(() => burstAt(width * 0.25, height * 0.38, 34), 220);
    window.setTimeout(() => burstAt(width * 0.75, height * 0.38, 34), 400);
  }

  return { burstAt, grandCelebration };
}

function initMusicBox(toggleBtn) {
  let audioCtx = null;
  let playing = false;
  let timerId = null;
  let step = 0;

  // Gentle cozy winter music-box notes (Hz)
  const melody = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880.0, 698.46,
    523.25, 659.25, 783.99, 1046.5,
    987.77, 783.99, 659.25, 587.33,
  ];

  function ensureContext() {
    if (audioCtx) return audioCtx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playNote(freq, volume = 0.032, duration = 1.15) {
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.04);
      overtone.stop(now + duration + 0.04);
    } catch {
      // Ignore audio failures gracefully
    }
  }

  function updateButton() {
    if (!toggleBtn) return;
    toggleBtn.setAttribute('aria-pressed', String(playing));
    const label = toggleBtn.querySelector('.music-toggle__label');
    if (label) {
      label.textContent = playing ? 'Играет' : 'Мелодия';
    }
  }

  function start() {
    if (playing) return;
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    playing = true;
    updateButton();

    const tick = () => {
      if (!playing || document.hidden) return;
      playNote(melody[step % melody.length]);
      step += 1;
    };

    tick();
    timerId = window.setInterval(tick, 680);
  }

  function stop() {
    playing = false;
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    updateButton();
  }

  function chime(freq = 880) {
    if (!playing) return;
    playNote(freq, 0.04, 0.65);
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (playing) {
        stop();
      } else {
        start();
      }
    });
  }

  return { start, stop, chime };
}

function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal-on-scroll');
  if (!nodes.length) return;

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
  );

  nodes.forEach((n) => observer.observe(n));
}

function getElementCenter(el) {
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function initApp() {
  const state = createBirthdayState(6);

  const snowCanvas = document.getElementById('snow-canvas');
  const confettiCanvas = document.getElementById('confetti-canvas');
  const musicToggle = document.getElementById('music-toggle');

  const envelopeScreen = document.getElementById('envelope-screen');
  const envelopeCard = document.getElementById('envelope-card');
  const openEnvelopeBtn = document.getElementById('open-envelope-btn');
  const mainContent = document.getElementById('main-content');

  const giftGrid = document.getElementById('gift-grid');
  const giftCounter = document.getElementById('gift-counter');
  const giftsCompleteNote = document.getElementById('gifts-complete-note');

  const couponCard = document.getElementById('coupon-card');
  const activateCouponBtn = document.getElementById('activate-coupon-btn');
  const couponStamp = document.getElementById('coupon-stamp');

  const candleBtn = document.getElementById('candle-btn');
  const candlePrompt = document.getElementById('candle-prompt');
  const wishMessage = document.getElementById('wish-message');
  const relightBtn = document.getElementById('relight-btn');

  document.body.classList.add('is-locked');

  initSnowCanvas(snowCanvas);
  const confetti = initConfettiEngine(confettiCanvas);
  const music = initMusicBox(musicToggle);

  // Stage 1: Envelope Reveal
  if (openEnvelopeBtn && envelopeCard && envelopeScreen && mainContent) {
    openEnvelopeBtn.addEventListener('click', () => {
      if (!state.openEnvelope()) return;

      openEnvelopeBtn.disabled = true;
      envelopeCard.classList.add('is-opening');

      const center = getElementCenter(openEnvelopeBtn);
      confetti.burstAt(center.x, center.y, 44);
      music.start();

      const delay = prefersReducedMotion() ? 40 : 620;
      window.setTimeout(() => {
        envelopeScreen.classList.add('is-leaving');
        mainContent.hidden = false;
        mainContent.setAttribute('aria-hidden', 'false');
        document.body.classList.remove('is-locked');
        window.scrollTo({ top: 0, behavior: 'auto' });
        initScrollReveal();

        window.setTimeout(() => {
          envelopeScreen.hidden = true;
        }, prefersReducedMotion() ? 20 : 720);
      }, delay);
    });
  }

  // Stage 5: 6 Tap-to-Unwrap Gift Cards
  if (giftGrid && giftCounter) {
    giftGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.gift-card');
      if (!card) return;
      const giftId = card.dataset.giftId;
      if (!giftId) return;

      const result = state.unwrapGift(giftId);
      if (!result.changed) return;

      card.classList.add('is-unwrapped');
      card.setAttribute('aria-expanded', 'true');
      giftCounter.textContent = `Открыто ${result.count} из 6`;

      const center = getElementCenter(card);
      confetti.burstAt(center.x, center.y, result.allUnlocked ? 46 : 20);
      music.chime(result.allUnlocked ? 1046.5 : 783.99);

      if (result.allUnlocked && giftsCompleteNote) {
        giftsCompleteNote.hidden = false;
      }
    });
  }

  // Stage 6: Birthday Coupon
  if (activateCouponBtn && couponCard && couponStamp) {
    activateCouponBtn.addEventListener('click', () => {
      if (!state.activateCoupon()) return;

      couponCard.classList.add('is-activated');
      activateCouponBtn.hidden = true;
      couponStamp.hidden = false;

      const center = getElementCenter(couponCard);
      confetti.burstAt(center.x, center.y, 44);
      music.chime(987.77);
    });
  }

  // Stage 7: Candle Wish Finale
  if (candleBtn && wishMessage) {
    candleBtn.addEventListener('click', () => {
      if (!state.blowCandle()) return;

      candleBtn.classList.add('is-blown');
      candleBtn.setAttribute('aria-label', 'Свечка задута — желание загадано');
      if (candlePrompt) {
        candlePrompt.textContent = 'Желание загадано ✨';
      }
      wishMessage.hidden = false;

      confetti.grandCelebration();
      music.chime(1046.5);
    });
  }

  if (relightBtn && candleBtn && wishMessage) {
    relightBtn.addEventListener('click', () => {
      if (!state.relightCandle()) return;

      candleBtn.classList.remove('is-blown');
      candleBtn.setAttribute('aria-label', 'Задуть свечку и загадать желание');
      if (candlePrompt) {
        candlePrompt.textContent = 'Нажми на огонёк, чтобы задуть свечку';
      }
      wishMessage.hidden = true;
    });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
