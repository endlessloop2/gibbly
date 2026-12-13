// Gibbly — webview: máquina de estados, paseo, globos de texto y renderizado.
(function () {
  'use strict';

  const vscode = acquireVsCodeApi();
  const S = window.GibblySprites;
  const scene = document.getElementById('scene');
  const canvas = document.getElementById('pet');
  const ctx = canvas.getContext('2d');
  const bubble = document.getElementById('bubble');

  // Duración de cada reacción (ms)
  const STICKY = { think: 120000, work: 120000, alert: 600000 }; // hasta el siguiente evento (o este tope)
  const TRANSIENT = { celebrate: 3200, worried: 3500, greet: 2600, eat: 3600, happy: 1600, tickle: 2200 };
  const TICKLE_WINDOW = 8000; // cosquillas seguidas dentro de esta ventana suben de nivel
  const TICKLE_FLEE_AT = 5;   // a la quinta seguida, huye
  const SLEEP_AFTER = 5 * 60 * 1000;
  const FRAME_MS = { walk: 160, work: 170, celebrate: 200, eat: 300, sleep: 700, tickle: 110, default: 280 };
  const WALK_SPEED = 9; // píxeles lógicos por segundo
  const GROUND = 4;

  // Textos propios del panel (las frases de cada mascota están en sprites.js).
  const UI = {
    en: {
      tooltip: (c) => `${c.name} · ${c.tasks} ${c.tasks === 1 ? 'task' : 'tasks'} done with Claude · click to say hi · rub to tickle`,
      hello: (name) => `I'm ${name}!`,
    },
    es: {
      tooltip: (c) => `${c.name} · ${c.tasks} ${c.tasks === 1 ? 'tarea completada' : 'tareas completadas'} con Claude · clic para saludar · frota para hacerle cosquillas`,
      hello: (name) => `¡Soy ${name}!`,
    },
  };

  const saved = vscode.getState() || {};
  let cfg = { pet: S.petId(saved.pet), lang: 'en', name: '', scale: 3, tasks: 0 };
  let x = typeof saved.x === 'number' ? saved.x : null;
  let dir = saved.dir || 1;
  let target = null;
  let sticky = null, stickyUntil = 0;
  let transient = null, transientUntil = 0;
  let ambient = 'idle', ambientUntil = Date.now() + 3000;
  let lastActivity = Date.now();
  let frame = 0, frameAt = 0;
  let blinkUntil = 0, nextBlink = Date.now() + 2500;
  let bubbleText = '', bubbleUntil = 0;
  let hopStart = 0;
  let lastKey = '';
  let lastLoop = performance.now();
  let lastSave = 0;
  let tickleHits = [];
  let tickleFeather = false;
  let lastTickle = 0;
  let fleeing = false;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => (arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : '');
  const pet = () => S.PETS[S.petId(cfg.pet)];
  const ui = () => UI[cfg.lang] || UI.en;
  const spriteW = () => S.W * cfg.scale;
  const spriteH = () => S.H * cfg.scale;
  const maxX = () => Math.max(0, scene.clientWidth - spriteW());

  function resize() {
    canvas.width = spriteW();
    canvas.height = spriteH();
    canvas.style.width = `${spriteW()}px`;
    canvas.style.height = `${spriteH()}px`;
    scene.style.minHeight = `${spriteH() + 48}px`;
    if (x === null) x = maxX() / 2;
    x = Math.min(Math.max(0, x), maxX());
    lastKey = '';
  }

  function say(text, ms = 2600) {
    if (!text) return;
    bubbleText = text;
    bubbleUntil = Date.now() + ms;
  }

  function phrase(kind) {
    const phrases = pet().phrases[cfg.lang] || pet().phrases.en;
    return pick(phrases[kind]);
  }

  function ambientState(now) {
    if (now - lastActivity > SLEEP_AFTER) return 'sleep';
    if (ambient === 'sleep') ambient = 'idle';
    if (ambient === 'walk') return 'walk';
    if (now > ambientUntil) {
      if (maxX() > 30 && Math.random() < 0.55) {
        target = rand(0, maxX());
        dir = target >= x ? 1 : -1;
        ambient = 'walk';
        return 'walk';
      }
      ambientUntil = now + rand(3000, 8000);
    }
    return 'idle';
  }

  function react(msg) {
    const now = Date.now();
    const r = msg.reaction;
    const wasSleeping = !sticky && !transient && now - lastActivity > SLEEP_AFTER;
    if (r !== 'sleep') lastActivity = now;
    if (msg.clear) sticky = null;
    if (ambient === 'walk') { ambient = 'idle'; ambientUntil = now + 4000; }

    switch (r) {
      case 'tickle':
        tickle(!!msg.byMouse);
        return;
      case 'idle':
        sticky = null;
        transient = null;
        return;
      case 'sleep':
        sticky = null;
        transient = null;
        lastActivity = now - SLEEP_AFTER - 1;
        bubbleUntil = 0;
        return;
      case 'think':
      case 'work':
      case 'alert':
        if (sticky !== r) {
          if (r === 'alert' || r === 'think' || Math.random() < 0.4) say(msg.say || phrase(r), r === 'alert' ? 4000 : 2200);
        }
        sticky = r;
        stickyUntil = now + STICKY[r];
        if (wasSleeping) { transient = 'greet'; transientUntil = now + 900; }
        return;
      default: {
        const state = r === 'fixed' ? 'happy' : r;
        transient = state;
        transientUntil = now + (TRANSIENT[state] || 2500);
        hopStart = now;
        say(msg.say || phrase(r) || phrase(state));
      }
    }
  }

  /** Cosquillas: cuantas más seguidas, más se ríe; si te pasas, huye. */
  function tickle(byMouse) {
    const now = Date.now();
    lastTickle = now;
    lastActivity = now;
    tickleHits = tickleHits.filter((t) => now - t < TICKLE_WINDOW);
    tickleHits.push(now);
    const n = tickleHits.length;
    if (n >= TICKLE_FLEE_AT && !sticky) {
      flee();
      return;
    }
    if (ambient === 'walk') { ambient = 'idle'; target = null; ambientUntil = now + 4000; }
    tickleFeather = !byMouse;
    transient = 'tickle';
    transientUntil = now + TRANSIENT.tickle;
    hopStart = now;
    say(phrase(n >= 4 ? 'tickleMax' : n >= 2 ? 'tickleMore' : 'tickle'), 2200);
  }

  function flee() {
    tickleHits = [];
    transient = null;
    say(phrase('tickleFlee'), 2600);
    target = x < maxX() / 2 ? maxX() : 0;
    dir = target >= x ? 1 : -1;
    ambient = 'walk';
    fleeing = true;
  }

  function render(state, blink) {
    const flip = dir < 0;
    const feather = state === 'tickle' && tickleFeather;
    const key = `${cfg.pet}|${state}|${frame % 4}|${blink}|${flip}|${cfg.scale}|${feather}`;
    if (key === lastKey) return;
    lastKey = key;
    S.paint(ctx, S.render(cfg.pet, { state, f: frame, blink, feather }), cfg.scale, flip);
  }

  function updateBubble(state, now, hop) {
    let text = '';
    if (now < bubbleUntil) text = bubbleText;
    else if (state === 'think') text = '.'.repeat((frame % 3) + 1);
    else if (state === 'sleep') text = 'z'.repeat((frame % 3) + 1) + 'Z';
    else if (state === 'alert') text = '!';
    if (!text) {
      bubble.classList.add('hidden');
      return;
    }
    if (bubble.textContent !== text) bubble.textContent = text;
    bubble.classList.remove('hidden');
    const bw = bubble.offsetWidth;
    const center = x + spriteW() / 2;
    const left = Math.min(Math.max(4, center - bw / 2), Math.max(4, scene.clientWidth - bw - 4));
    bubble.style.left = `${left}px`;
    bubble.style.bottom = `${GROUND + spriteH() * 0.82 + hop}px`;
    bubble.style.setProperty('--tail-x', `${Math.min(Math.max(10, center - left), bw - 10)}px`);
  }

  function loop(t) {
    const now = Date.now();
    const dt = Math.min(0.1, (t - lastLoop) / 1000);
    lastLoop = t;

    if (transient && now > transientUntil) transient = null;
    if (sticky && now > stickyUntil) sticky = null;
    const state = transient || sticky || ambientState(now);

    if (now - frameAt > (FRAME_MS[state] || FRAME_MS.default)) {
      frame++;
      frameAt = now;
    }
    if (now > nextBlink) {
      blinkUntil = now + 150;
      nextBlink = now + rand(2500, 6500);
    }
    const blink = now < blinkUntil;

    if (state === 'walk' && target !== null) {
      const step = WALK_SPEED * (fleeing ? 3 : 1) * cfg.scale * dt;
      if (Math.abs(target - x) <= step) {
        x = target;
        target = null;
        fleeing = false;
        ambient = 'idle';
        ambientUntil = now + rand(4000, 10000);
      } else {
        x += Math.sign(target - x) * step;
      }
    }
    x = Math.min(Math.max(0, x), maxX());

    let hop = 0;
    if (state === 'celebrate') hop = Math.abs(Math.sin((now - hopStart) / 160)) * 4 * cfg.scale;
    else if ((state === 'happy' || state === 'greet') && now - hopStart < 450) hop = Math.sin(((now - hopStart) / 450) * Math.PI) * 3 * cfg.scale;
    else if (state === 'tickle') hop = Math.abs(Math.sin((now - hopStart) / 90)) * cfg.scale;
    const shake = state === 'tickle' ? (frame % 2 ? 1 : -1) * Math.ceil(cfg.scale / 2) : 0;

    render(state, blink);
    canvas.style.left = `${Math.round(x + shake)}px`;
    canvas.style.bottom = `${Math.round(GROUND - cfg.scale + hop)}px`;
    updateBubble(state, now, hop);

    if (now - lastSave > 2000) {
      lastSave = now;
      vscode.setState({ x, dir, pet: cfg.pet });
    }
    requestAnimationFrame(loop);
  }

  // Frotar el ratón sobre la mascota (varios cambios de dirección seguidos) = cosquillas.
  const rub = { x: null, y: null, dx: 0, dy: 0, flips: [] };
  canvas.addEventListener('mousemove', (e) => {
    const now = Date.now();
    if (rub.x === null) { rub.x = e.clientX; rub.y = e.clientY; return; }
    const mx = e.clientX - rub.x;
    const my = e.clientY - rub.y;
    if (Math.abs(mx) < 3 && Math.abs(my) < 3) return;
    rub.x = e.clientX;
    rub.y = e.clientY;
    for (const [d, key] of [[Math.sign(mx), 'dx'], [Math.sign(my), 'dy']]) {
      if (d && d !== rub[key]) {
        if (rub[key]) rub.flips.push(now);
        rub[key] = d;
      }
    }
    rub.flips = rub.flips.filter((t) => now - t < 900);
    if (transient === 'tickle' && !tickleFeather) transientUntil = Math.max(transientUntil, now + 600);
    if (rub.flips.length >= 4 && now - lastTickle > 1000) {
      rub.flips = [];
      tickle(true);
    }
  });
  canvas.addEventListener('mouseleave', () => {
    rub.x = rub.y = null;
    rub.dx = rub.dy = 0;
    rub.flips = [];
  });

  canvas.addEventListener('click', () => {
    const sleeping = !sticky && !transient && Date.now() - lastActivity > SLEEP_AFTER;
    react({ reaction: sleeping ? 'greet' : 'happy', say: sleeping ? phrase('greet') : `${phrase('happy')}` });
  });

  window.addEventListener('message', (e) => {
    const msg = e.data || {};
    if (msg.type === 'config') {
      const changed = msg.pet !== cfg.pet;
      cfg = { ...cfg, ...msg };
      resize();
      document.documentElement.lang = cfg.lang;
      canvas.title = ui().tooltip(cfg);
      if (changed) say(ui().hello(cfg.name), 2500);
    } else if (msg.type === 'react') {
      react(msg);
    }
  });

  window.addEventListener('resize', resize);
  resize();
  vscode.postMessage({ type: 'ready' });
  requestAnimationFrame(loop);
})();
