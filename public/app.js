/*
 * Jueguito Navideño — Adivina tu Edad
 * Lógica del menú, la ronda de 3 minutos, sonidos, confeti y arte pixelado.
 */
(function () {
  'use strict';

  /* ============================================================
     Configuración
     ============================================================ */

  const CONFIG = {
    duration: 180, // 3 minutos
    minAge: 1,
    maxAge: 100,
    countdownStepMs: 850,
    countdownGoMs: 750,
    urgentMs: 10000,
  };

  // ?dur=5..180 permite acortar la ronda (útil pa' probar el final del tiempo)
  const durQuery = Number(new URLSearchParams(window.location.search).get('dur'));
  if (Number.isFinite(durQuery) && durQuery >= 5 && durQuery <= 180) {
    CONFIG.duration = Math.floor(durQuery);
  }

  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============================================================
     Frases de la familia (orientales, con yapa argentina)
     ============================================================ */

  const WIN_FLAVORS = [
    '¡Naguará! Lo adivinaste sin sudar la gota gorda.',
    "¡Fino, fino! Ese arenque se va directo pa' la nevera.",
    '¡Chamo, te la comiste! Y de postre, pan de jamón.',
    '¡Eso, mi pana! Puro talento oriental.',
    '¡Bárbaro! Ni el chivo margariteño salta tan alto.',
    '¡Ajá! Sabía que no te ibas a quedar con las ganas.',
    '¡Te luces! Hasta el pelícano de Cumaná te aplaude.',
    '¡Qué chévere! Esa fue una adivinada de las buenas.',
    '¡De una, mi pana! La edad cayó redondita.',
    '¡Epa! Eso se celebra con turrón de coco margariteño.',
  ];

  const LOSE_FLAVORS = [
    'Te quedaste con las ganas del pan de jamón.',
    'Te quedaste sin ponche crema y sin turrón.',
    'Te tocó el recorte de la hallaca, mi pana.',
    'Esa edad estaba más escondida que una perla en La Restinga.',
    'Ni el pelícano del muelle de Cumaná la vio venir.',
    'Te tocó lavar el budare. ¡A otro round!',
    'Preguntando se llega a Roma… pero esta vez no, chamo.',
    'Se te enfrió la empanada de cazón esperando.',
    'La Sultana del Guarapiche te manda un consuelo.',
    'Tranquilo, chamo: de los errores también se aprende.',
  ];

  const TIMEOUT_FLAVORS = [
    'Se te quemó la hallaca.',
    'El tiempo se fue volando como pelícano al mediodía.',
    'Te quedaste sin ponche crema ni pan de jamón.',
    'El reloj corrió más rápido que chivo en La Restinga.',
    'Tiempo agotado: puro recorte de hallaca.',
    '¡Chispita! El reloj no perdona.',
    'Ni a la cuenta de la abuela llegaste.',
    'Se acabó el tiempo, mi pana. La próxima es la tuya.',
  ];

  const RESULTS = {
    win: {
      emojis: ['🎉', '🤣', '🐟'],
      title: '¡Oh waoooooo!',
      sub: '¡Te ganaste un arenque!',
      flavors: WIN_FLAVORS,
    },
    lose: {
      emojis: ['😂', '🦆', '😭'],
      title: '¡Te pasaste de pato!',
      sub: 'No te toca hallaca 😂',
      flavors: LOSE_FLAVORS,
    },
    timeout: {
      emojis: ['⏰', '😱', '🔥'],
      title: '¡Se acabó el tiempo!',
      sub: 'No te toca hallaca 😭',
      flavors: TIMEOUT_FLAVORS,
    },
  };

  const NO_REPEAT = new WeakMap();

  function pick(pool) {
    if (!pool || pool.length === 0) return '';
    if (pool.length === 1) return pool[0];
    let i;
    do {
      i = Math.floor(Math.random() * pool.length);
    } while (i === NO_REPEAT.get(pool));
    NO_REPEAT.set(pool, i);
    return pool[i];
  }

  let lastAge = null;

  function rollAge() {
    let age;
    do {
      age = Math.floor(Math.random() * (CONFIG.maxAge - CONFIG.minAge + 1)) + CONFIG.minAge;
    } while (age === lastAge);
    lastAge = age;
    return age;
  }

  /* ============================================================
     Arte pixelado
     ============================================================ */

  const ART = globalThis.JUEGUITO_ART || { PALETTE: {}, SPRITES: {} };

  function drawSprite(canvas, name, scale) {
    const rows = ART.SPRITES[name];
    if (!rows) return;
    const px = Number(scale) || 6;
    const width = Math.max(...rows.map((r) => r.length));
    canvas.width = width;
    canvas.height = rows.length;
    canvas.style.width = width * px + 'px';
    canvas.style.height = rows.length * px + 'px';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const color = ART.PALETTE[row[x]];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function hydrateSprites(root) {
    (root || document).querySelectorAll('canvas[data-sprite]').forEach((canvas) => {
      drawSprite(canvas, canvas.dataset.sprite, canvas.dataset.scale);
    });
  }

  /* ============================================================
     Sonidos (WebAudio, sintetizados nomás)
     ============================================================ */

  const Sound = (() => {
    let ctx = null;
    let muted = false;
    try {
      muted = window.localStorage.getItem('jueguito.sonido') === 'off';
    } catch (e) { /* sin storage: seguimos con sonido */ }

    function getCtx() {
      if (muted) return null;
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return ctx;
      } catch (e) {
        return null;
      }
    }

    function tone(freq, at, dur, opts) {
      const options = opts || {};
      const c = getCtx();
      if (!c) return;
      try {
        const t0 = c.currentTime + Math.max(0, at);
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = options.type || 'square';
        osc.frequency.setValueAtTime(freq, t0);
        if (options.slideTo) {
          osc.frequency.exponentialRampToValueAtTime(options.slideTo, t0 + dur);
        }
        const vol = options.vol == null ? 0.05 : options.vol;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
      } catch (e) { /* audio bloqueado: no pasa nada */ }
    }

    function seq(notes) {
      notes.forEach((n) => tone(n[0], n[1], n[2], n[3]));
    }

    return {
      isMuted() {
        return muted;
      },
      unlock() {
        getCtx();
      },
      toggle() {
        muted = !muted;
        try {
          window.localStorage.setItem('jueguito.sonido', muted ? 'off' : 'on');
        } catch (e) { /* nada */ }
        if (!muted) tone(700, 0, 0.06, { vol: 0.04 });
        return muted;
      },
      click() {
        tone(700, 0, 0.06, { vol: 0.04 });
      },
      countBeep() {
        tone(440, 0, 0.1, { vol: 0.05 });
      },
      go() {
        seq([
          [523.25, 0, 0.07],
          [659.25, 0.07, 0.07],
          [783.99, 0.14, 0.16],
        ]);
      },
      start() {
        seq([
          [659.25, 0, 0.09],
          [880, 0.09, 0.16],
        ]);
      },
      tick(secLeft) {
        // pito cortito en los últimos 10 segundos
        tone(900 + (10 - secLeft) * 35, 0, 0.045, { vol: 0.035 });
      },
      win() {
        seq([
          [523.25, 0, 0.09],
          [659.25, 0.09, 0.09],
          [783.99, 0.18, 0.09],
          [1046.5, 0.27, 0.16],
          [783.99, 0.45, 0.08],
          [1046.5, 0.53, 0.08],
          [1318.5, 0.61, 0.34],
          [1046.5, 0.61, 0.34],
          [1568, 0.61, 0.34],
        ]);
      },
      lose() {
        // trombón triste: ¡te pasaste de pato!
        seq([
          [392, 0, 0.2, { type: 'triangle', vol: 0.09 }],
          [369.99, 0.2, 0.2, { type: 'triangle', vol: 0.09 }],
          [349.23, 0.4, 0.2, { type: 'triangle', vol: 0.09 }],
          [311.13, 0.62, 0.55, { type: 'triangle', vol: 0.09, slideTo: 233.08 }],
        ]);
      },
      timeout() {
        // alarma de reloj + bajón final
        for (let i = 0; i < 4; i++) {
          seq([
            [988, i * 0.24, 0.1, { vol: 0.045 }],
            [740, i * 0.24 + 0.11, 0.1, { vol: 0.045 }],
          ]);
        }
        seq([[220, 1.05, 0.5, { type: 'sawtooth', vol: 0.045, slideTo: 110 }]]);
      },
    };
  })();

  /* ============================================================
     Referencias del DOM
     ============================================================ */

  const $ = (sel, root) => (root || document).querySelector(sel);

  const views = {
    menu: $('#view-menu'),
    prep: $('#view-prep'),
    game: $('#view-game'),
    result: $('#view-result'),
  };

  const soundBtn = $('#sound-toggle');
  const btnAge = $('#btn-age');
  const prepBack = $('#prep-back');
  const btnStart = $('#btn-start');
  const btnWin = $('#btn-win');
  const btnLose = $('#btn-lose');
  const btnAgain = $('#btn-again');
  const btnMenu2 = $('#btn-menu-2');
  const countdownEl = $('#countdown');
  const countdownNum = $('#countdown-num');
  const agePanel = $('#age-panel');
  const ageNumber = $('#age-number');
  const timerText = $('#timer-text');
  const progressFill = $('#progress-fill');
  const resultCard = $('#result-card');
  const resultEmojis = $('#result-emojis');
  const resultTitle = $('#result-title');
  const resultSub = $('#result-sub');
  const resultFlavor = $('#result-flavor');
  const resultAge = $('#result-age');
  const resultArt = $('#result-art');
  const skyCanvas = $('#sky');
  const fxCanvas = $('#fx');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  const btnInstall = $('#btn-install');
  const installDialog = $('#install-dialog');
  const installSteps = $('#install-steps');
  const installClose = $('#install-close');

  /* ============================================================
     Estado de la ronda
     ============================================================ */

  const state = {
    view: 'menu',
    phase: 'idle', // idle | countdown | playing | result
    outcome: null,
    age: null,
    endAt: 0,
    lastTickSec: null,
  };

  let roundTimers = [];
  let rafId = 0;
  let wakeLock = null;

  function later(fn, ms) {
    const id = window.setTimeout(() => {
      roundTimers = roundTimers.filter((t) => t !== id);
      fn();
    }, ms);
    roundTimers.push(id);
    return id;
  }

  function clearLaters() {
    roundTimers.forEach((id) => window.clearTimeout(id));
    roundTimers = [];
  }

  async function requestWakeLock() {
    try {
      if (!('wakeLock' in navigator)) return;
      if (document.visibilityState !== 'visible') return;
      if (wakeLock) return;
      wakeLock = await navigator.wakeLock.request('screen');
      if (wakeLock && wakeLock.addEventListener) {
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (e) {
      wakeLock = null;
    }
  }

  function releaseWakeLock() {
    try {
      if (wakeLock && wakeLock.release) wakeLock.release();
    } catch (e) { /* nada */ }
    wakeLock = null;
  }

  function stopRound() {
    clearLaters();
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    views.game.classList.remove('is-urgent');
    views.game.dataset.phase = 'idle';
    btnWin.disabled = true;
    btnLose.disabled = true;
    releaseWakeLock();
    state.phase = 'idle';
  }

  function formatTime(totalSec) {
    const sec = Math.max(0, Math.floor(totalSec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  /* ============================================================
     Navegación entre vistas
     ============================================================ */

  function showOnly(name) {
    Object.keys(views).forEach((key) => {
      views[key].hidden = key !== name;
    });
    state.view = name;
    document.body.dataset.view = name;
    window.scrollTo(0, 0);
    const target = views[name];
    if (target && target.focus) {
      try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
    }
  }

  function showView(name) {
    stopRound();
    stopConfetti();
    showOnly(name);
  }

  /* ============================================================
     Ronda: cuenta regresiva -> juego -> resultado
     ============================================================ */

  function setCountdownLabel(label, isGo) {
    countdownNum.textContent = label;
    countdownNum.classList.toggle('is-go', !!isGo);
    countdownNum.classList.remove('pop');
    void countdownNum.offsetWidth; // reinicia la animación
    countdownNum.classList.add('pop');
  }

  function startRound() {
    stopRound();
    stopConfetti();

    state.outcome = null;
    state.age = null;
    state.lastTickSec = null;
    state.phase = 'countdown';

    showOnly('game');
    views.game.dataset.phase = 'countdown';
    timerText.textContent = formatTime(CONFIG.duration);
    progressFill.style.transform = 'scaleX(1)';
    agePanel.hidden = true;
    countdownEl.hidden = false;
    btnWin.disabled = true;
    btnLose.disabled = true;

    const beats = ['3', '2', '1'];
    beats.forEach((label, i) => {
      later(() => {
        if (state.phase !== 'countdown') return;
        setCountdownLabel(label, false);
        Sound.countBeep();
      }, i * CONFIG.countdownStepMs);
    });

    const goAt = beats.length * CONFIG.countdownStepMs;
    later(() => {
      if (state.phase !== 'countdown') return;
      setCountdownLabel('¡YA!', true);
      Sound.go();
    }, goAt);

    later(beginPlay, goAt + CONFIG.countdownGoMs);
  }

  function beginPlay() {
    if (state.phase !== 'countdown') return;

    state.age = rollAge();
    state.phase = 'playing';
    state.lastTickSec = null;

    views.game.dataset.phase = 'playing';
    ageNumber.textContent = String(state.age);
    countdownEl.hidden = true;
    agePanel.hidden = false;
    btnWin.disabled = false;
    btnLose.disabled = false;

    state.endAt = performance.now() + CONFIG.duration * 1000;
    requestWakeLock();
    Sound.start();
    rafId = window.requestAnimationFrame(tick);
  }

  function tick(now) {
    if (state.phase !== 'playing') return;

    const totalMs = CONFIG.duration * 1000;
    const remainingMs = Math.max(0, state.endAt - now);
    const secLeft = Math.ceil(remainingMs / 1000);

    timerText.textContent = formatTime(secLeft);
    progressFill.style.transform = 'scaleX(' + (remainingMs / totalMs).toFixed(4) + ')';

    const urgent = remainingMs <= CONFIG.urgentMs && remainingMs > 0;
    if (urgent !== views.game.classList.contains('is-urgent')) {
      views.game.classList.toggle('is-urgent', urgent);
    }
    if (urgent && secLeft !== state.lastTickSec) {
      state.lastTickSec = secLeft;
      Sound.tick(secLeft);
    }

    if (remainingMs <= 0) {
      finish('timeout');
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function renderResultArt(outcome) {
    if (!resultArt) return;
    resultArt.replaceChildren();
    const sprites =
      outcome === 'win'
        ? [['pelicano', 7], ['estrella', 3], ['arenque', 7]]
        : outcome === 'lose'
          ? [['pato', 8], ['hallaca', 6]]
          : [['reloj', 8], ['hallaca', 6]];

    sprites.forEach(([name, scale], i) => {
      const canvas = document.createElement('canvas');
      canvas.dataset.sprite = name;
      canvas.dataset.scale = String(scale);
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.setProperty('--i', String(i));
      resultArt.appendChild(canvas);
      drawSprite(canvas, name, scale);
    });
  }

  function finish(outcome) {
    if (state.phase !== 'playing') return;

    const age = state.age;
    stopRound();
    stopConfetti();

    state.phase = 'result';
    state.outcome = outcome;

    const copy = RESULTS[outcome];
    resultCard.dataset.outcome = outcome;
    resultEmojis.replaceChildren(
      ...copy.emojis.map((emoji, i) => {
        const span = document.createElement('span');
        span.textContent = emoji;
        span.style.setProperty('--i', String(i));
        return span;
      })
    );
    resultTitle.textContent = copy.title;
    resultSub.textContent = copy.sub;
    resultFlavor.textContent = pick(copy.flavors);
    resultAge.textContent = String(age);
    renderResultArt(outcome);

    showOnly('result');

    if (outcome === 'win') {
      Sound.win();
      celebrate();
    } else if (outcome === 'lose') {
      Sound.lose();
    } else {
      Sound.timeout();
    }
  }

  /* ============================================================
     Confeti pixelado (victoria)
     ============================================================ */

  const CONFETTI_COLORS = ['#ffcc33', '#d62839', '#2f9e63', '#74acdf', '#fff4dc', '#ef8b2c', '#ff9eb0', '#1f3a93'];
  let fxRaf = 0;
  let fxParticles = [];
  let fxUntil = 0;

  function stopConfetti() {
    if (fxRaf) {
      window.cancelAnimationFrame(fxRaf);
      fxRaf = 0;
    }
    fxParticles = [];
    if (fxCtx && fxCanvas) {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    }
  }

  function celebrate() {
    if (REDUCED_MOTION || !fxCtx || !fxCanvas) return;
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
    fxParticles = [];
    const count = 150;
    for (let i = 0; i < count; i++) {
      const sizes = [6, 8, 10, 12];
      fxParticles.push({
        x: Math.random() * fxCanvas.width,
        y: -20 - Math.random() * fxCanvas.height * 0.55,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 1.6 + Math.random() * 2.8,
        w: sizes[Math.floor(Math.random() * sizes.length)],
        h: sizes[Math.floor(Math.random() * sizes.length)] * 0.6,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.04 + Math.random() * 0.05,
      });
    }
    fxUntil = performance.now() + 4500;
    if (fxRaf) window.cancelAnimationFrame(fxRaf);
    fxRaf = window.requestAnimationFrame(fxStep);
  }

  function fxStep(now) {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    let alive = false;
    for (let i = 0; i < fxParticles.length; i++) {
      const p = fxParticles[i];
      p.wobble += p.wobbleSpeed;
      p.x += p.vx + Math.sin(p.wobble) * 0.8;
      p.y += p.vy;
      if (p.y < fxCanvas.height + 24) {
        alive = true;
        fxCtx.fillStyle = p.color;
        fxCtx.fillRect(Math.round(p.x), Math.round(p.y), p.w, Math.round(p.h));
      }
    }
    if (alive && now < fxUntil) {
      fxRaf = window.requestAnimationFrame(fxStep);
    } else {
      stopConfetti();
    }
  }

  /* ============================================================
     Cielo estrellado de fondo
     ============================================================ */

  function initSky() {
    if (!skyCanvas) return;
    const ctx = skyCanvas.getContext('2d');
    if (!ctx) return;
    let stars = [];
    let skyRaf = 0;

    function makeStars() {
      skyCanvas.width = window.innerWidth;
      skyCanvas.height = window.innerHeight;
      const area = skyCanvas.width * skyCanvas.height;
      const count = Math.max(26, Math.min(84, Math.round(area / 15000)));
      stars = [];
      for (let i = 0; i < count; i++) {
        const big = Math.random() < 0.2;
        const colors = ['#fff4dc', '#fff4dc', '#fff4dc', '#ffcc33', '#74acdf'];
        stars.push({
          x: Math.floor(Math.random() * (skyCanvas.width / 2)) * 2,
          y: Math.floor((Math.random() * skyCanvas.height * 0.85) / 2) * 2,
          s: big ? 3 : 2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.4,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    function drawSky(now) {
      ctx.clearRect(0, 0, skyCanvas.width, skyCanvas.height);
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        let alpha = 0.8;
        if (!REDUCED_MOTION) {
          alpha = 0.45 + 0.45 * Math.sin((now / 1000) * st.speed + st.phase);
        }
        alpha = Math.max(0.18, alpha);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(st.x, st.y, st.s, st.s);
        if (st.s === 3) {
          ctx.globalAlpha = alpha * 0.55;
          ctx.fillRect(st.x - 2, st.y + 1, 7, 1);
          ctx.fillRect(st.x + 1, st.y - 2, 1, 7);
        }
      }
      ctx.globalAlpha = 1;
      if (!REDUCED_MOTION) skyRaf = window.requestAnimationFrame(drawSky);
    }

    function refresh() {
      if (skyRaf) {
        window.cancelAnimationFrame(skyRaf);
        skyRaf = 0;
      }
      makeStars();
      drawSky(performance.now());
    }

    refresh();
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(refresh, 160);
    });
  }

  /* ============================================================
     Guirnaldas
     ============================================================ */

  const BUNTING_COLORS = ['#ffcc33', '#1f3a93', '#d62839', '#74acdf', '#fff4dc', '#74acdf', '#2f9e63', '#d62839', '#ffcc33', '#fff4dc'];

  function buildBunting() {
    const many = window.innerWidth >= 480 ? 18 : 14;
    document.querySelectorAll('[data-bunting]').forEach((el) => {
      const mini = el.classList.contains('bunting--mini');
      const count = mini ? Math.min(many, 16) : many;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const flag = document.createElement('i');
        flag.style.setProperty('--c', BUNTING_COLORS[i % BUNTING_COLORS.length]);
        flag.style.setProperty('--i', String(i));
        frag.appendChild(flag);
      }
      el.replaceChildren(frag);
    });
  }

  /* ============================================================
     Botón de sonido
     ============================================================ */

  function syncSoundButton() {
    if (!soundBtn) return;
    const muted = Sound.isMuted();
    soundBtn.textContent = muted ? '🔇' : '🔊';
    soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.setAttribute('aria-label', muted ? 'Activar sonidos' : 'Silenciar sonidos');
  }

  /* ============================================================
     PWA: service worker e instalar al inicio
     ============================================================ */

  let deferredInstallPrompt = null;

  const IS_IOS =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function isStandalone() {
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
  }

  function syncInstallButton() {
    if (!btnInstall) return;
    btnInstall.hidden = isStandalone();
    btnInstall.innerHTML = deferredInstallPrompt
      ? '<span aria-hidden="true">📲</span> Instalar jueguito'
      : '<span aria-hidden="true">📲</span> Agregar al inicio';
  }

  function fillInstallSteps() {
    if (!installSteps) return;
    const steps = IS_IOS
      ? [
          'Tocá el botón <strong>Compartir</strong> <span class="emoji" aria-hidden="true">⬆️</span> abajo en Safari.',
          'Deslizá y elegí <strong>«Agregar a inicio»</strong> <span class="emoji" aria-hidden="true">➕</span>.',
          'Tocá <strong>Agregar</strong> arriba a la derecha. ¡Y listo! <span class="emoji" aria-hidden="true">🎄</span>',
        ]
      : [
          'Abrí el menú del navegador (<strong>⋮</strong> o <strong>⋯</strong>).',
          'Buscá <strong>«Instalar app»</strong> o <strong>«Agregar a pantalla principal»</strong> <span class="emoji" aria-hidden="true">📲</span>.',
          'Confirmá y listo: el jueguito queda en tu inicio. <span class="emoji" aria-hidden="true">🎄</span>',
        ];
    installSteps.innerHTML = steps.map((step) => '<li>' + step + '</li>').join('');
  }

  async function handleInstallClick() {
    Sound.click();
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          deferredInstallPrompt = null;
          syncInstallButton();
        }
      } catch (e) { /* nada */ }
      return;
    }
    if (!installDialog) return;
    fillInstallSteps();
    if (typeof installDialog.showModal === 'function') {
      installDialog.showModal();
    } else {
      installDialog.setAttribute('open', '');
    }
  }

  function closeInstallDialog() {
    if (!installDialog) return;
    if (typeof installDialog.close === 'function') {
      installDialog.close();
    } else {
      installDialog.removeAttribute('open');
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  /* ============================================================
     Eventos
     ============================================================ */

  function bindEvents() {
    btnAge.addEventListener('click', () => {
      Sound.click();
      showView('prep');
    });

    prepBack.addEventListener('click', () => {
      Sound.click();
      showView('menu');
    });

    btnStart.addEventListener('click', () => {
      Sound.unlock();
      Sound.click();
      startRound();
    });

    btnWin.addEventListener('click', () => finish('win'));
    btnLose.addEventListener('click', () => finish('lose'));

    btnAgain.addEventListener('click', () => {
      Sound.click();
      showView('prep');
    });

    btnMenu2.addEventListener('click', () => {
      Sound.click();
      showView('menu');
    });

    soundBtn.addEventListener('click', () => {
      Sound.toggle();
      syncSoundButton();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (state.view === 'prep' || state.view === 'result')) {
        showView('menu');
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && state.phase === 'playing') {
        requestWakeLock();
      }
    });

    window.addEventListener('pointerdown', () => Sound.unlock(), { once: true, passive: true });

    if (btnInstall) {
      btnInstall.addEventListener('click', handleInstallClick);
    }
    if (installClose) {
      installClose.addEventListener('click', () => {
        Sound.click();
        closeInstallDialog();
      });
    }
    if (installDialog) {
      installDialog.addEventListener('click', (e) => {
        if (e.target === installDialog) closeInstallDialog();
      });
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      syncInstallButton();
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      syncInstallButton();
    });
    if (window.matchMedia) {
      const standaloneMq = window.matchMedia('(display-mode: standalone)');
      if (standaloneMq.addEventListener) standaloneMq.addEventListener('change', syncInstallButton);
      else if (standaloneMq.addListener) standaloneMq.addListener(syncInstallButton);
    }
  }

  /* ============================================================
     Arranque
     ============================================================ */

  function init() {
    buildBunting();
    hydrateSprites();
    syncSoundButton();
    syncInstallButton();
    initSky();
    bindEvents();
    registerServiceWorker();
    showOnly('menu');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
