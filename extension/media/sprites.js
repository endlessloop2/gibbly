/*
 * Gibbly — sprites pixel art.
 *
 * Cada mascota se dibuja con formas simples (elipses, líneas, rectángulos) que se
 * rasterizan a una cuadrícula de W×H píxeles lógicos. Cada parte del cuerpo va en su
 * propia "capa" con contorno automático, lo que da el aspecto de pixel art dibujado a mano.
 *
 * Funciona en el webview (window.GibblySprites) y en Node (module.exports), para que la
 * extensión reutilice los metadatos y scripts/preview.js genere hojas de sprites en PNG.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GibblySprites = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const W = 40;
  const H = 34;

  // ───────────────────────── Cuadrícula ─────────────────────────
  class Grid {
    constructor(w = W, h = H) {
      this.w = w;
      this.h = h;
      this.px = new Array(w * h).fill(null);
    }
    set(x, y, c) {
      x = Math.floor(x);
      y = Math.floor(y);
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
    }
    get(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
      return this.px[y * this.w + x];
    }
    rect(x, y, w, h, c) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    }
    ellipse(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          const dx = (x + 0.5 - cx) / rx;
          const dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) this.set(x, y, c);
        }
      }
    }
    line(x0, y0, x1, y1, c, t = 1) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 3;
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        const y = y0 + ((y1 - y0) * i) / n;
        if (t <= 1) this.set(x, y, c);
        else this.ellipse(x, y, t / 2, t / 2, c);
      }
    }
    path(points, c, t) {
      for (let i = 1; i < points.length; i++) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[i];
        this.line(x0, y0, x1, y1, c, t);
      }
    }
    pixels(list, c) {
      for (const [x, y] of list) this.set(x, y, c);
    }
    outline(c) {
      const add = [];
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          if (this.get(x, y)) continue;
          if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
        }
      }
      for (const [x, y] of add) this.set(x, y, c);
    }
    over(other) {
      for (let i = 0; i < this.px.length; i++) if (other.px[i]) this.px[i] = other.px[i];
    }
  }

  /** Dibuja fn en una capa nueva, le pone contorno y la compone encima de g. */
  function layer(g, outlineColor, fn) {
    const t = new Grid(g.w, g.h);
    fn(t);
    t.outline(outlineColor);
    g.over(t);
  }

  const alt = (f, n = 2) => f % n;

  // ───────────────────────── Accesorios ─────────────────────────
  const PROP = {
    lid: '#c3cad3',
    lidDark: '#8b949e',
    screen: '#7ec8ff',
    banana: '#f7d23e',
    bananaTip: '#6b4a1e',
    bone: '#f4efe6',
    grass: '#4caf50',
    grassDark: '#2e7d32',
    orange: '#f39c12',
    tongue: '#ff7a9a',
    sweat: '#7ec8ff',
    blush: '#ff8fab',
    fig: '#7b3f7a',
    feather: '#f4f6fb',
    quill: '#9aa3b5',
    featherOutline: '#4a5160',
  };

  /** Pluma de cosquillas: la punta en (x, y) y el cuerpo hacia abajo, a un lado (sx = ±1). */
  function feather(g, x, y, sx) {
    layer(g, PROP.featherOutline, (t) => {
      t.line(x, y, x + sx * 4, y + 3, PROP.feather, 2.4);
      t.line(x + sx * 4, y + 3, x + sx * 6, y + 4.5, PROP.quill, 1);
    });
  }

  function banana(t, x, y) {
    t.path([[x, y], [x + 1.5, y - 2], [x + 2, y - 4]], PROP.banana, 2);
    t.set(x + 2, y - 5, PROP.bananaTip);
  }

  function fig(t, x, y) {
    t.ellipse(x + 1, y - 1.5, 1.7, 1.9, PROP.fig);
    t.set(x + 1, y - 4, PROP.grass);
  }

  function laptopFront(g, outline, cx, by) {
    layer(g, outline, (t) => {
      t.rect(cx - 7, 23 + by, 14, 7, PROP.lid);
      t.rect(cx - 9, 30, 18, 2, PROP.lidDark);
      // logo: un platanito
      t.pixels([[cx - 1, 26 + by], [cx, 27 + by], [cx + 1, 26 + by]], PROP.banana);
    });
  }

  function laptopSide(g, outline, x) {
    layer(g, outline, (t) => {
      t.rect(x, 30, 8, 2, PROP.lidDark);
      t.line(x + 8, 31, x + 9, 23, PROP.lid, 2);
    });
    // brillo de la pantalla del lado que mira la mascota
    g.line(x + 7, 29, x + 8, 24, PROP.screen, 1);
  }

  // ───────────────────────── Primates (mono y Punch) ─────────────────────────
  function primateExpression(state, f, blink) {
    switch (state) {
      case 'celebrate': return { eyes: 'happy', mouth: 'open' };
      case 'happy': return { eyes: 'happy', mouth: 'smile' };
      case 'greet': return { eyes: alt(f) ? 'happy' : 'open', mouth: 'smile' };
      case 'worried': return { eyes: 'open', brows: true, mouth: alt(f) ? 'frown' : 'flat' };
      case 'alert': return { eyes: 'open', mouth: 'open' };
      case 'think': return { eyes: blink ? 'closed' : 'up', mouth: 'flat' };
      case 'work': return { eyes: blink ? 'closed' : 'open', mouth: 'flat' };
      case 'eat': return { eyes: 'happy', mouth: alt(f) ? 'open' : 'flat' };
      case 'sleep': return { eyes: 'closed', mouth: 'flat' };
      case 'tickle': return { eyes: 'squeeze', mouth: 'laugh', blush: true };
      default: return { eyes: blink ? 'closed' : 'open', mouth: 'smile' };
    }
  }

  function drawPrimate(g, P, pose) {
    const { state, f, blink } = pose;
    const K = P.outline;
    const cx = 20;
    const walk = state === 'walk';
    const tickle = state === 'tickle';
    const breathe = alt(f, 4) < 2 ? 0 : 1;
    const by = state === 'sleep' ? 1 : walk || tickle ? alt(f) : (state === 'idle' || state === 'think') ? breathe : 0;
    const hy = P.headY + by;
    const sL = [cx - 6, 20.5 + by];
    const sR = [cx + 6, 20.5 + by];

    // Brazos: cada uno es una lista de puntos; "front" indica si va delante de la cabeza.
    const reach = P.reach || 0; // brazos más largos (gibón)
    const down = (side, swing = 0) => ({
      pts: [side < 0 ? sL : sR, [cx + side * (8.5 + reach * 0.4) + swing, 26 + by + reach]],
      front: false,
    });
    let arms;
    switch (state) {
      case 'walk':
        arms = P.walkArmsUp
          ? [ // los gibones caminan con los brazos en alto para equilibrarse
              { pts: [sL, [cx - 11, 17 + by], [cx - 14, 12 + by + alt(f)]], front: false },
              { pts: [sR, [cx + 11, 17 + by], [cx + 14, 12 + by + alt(f + 1)]], front: false },
            ]
          : [down(-1, alt(f) ? 1 : -1), down(1, alt(f) ? 1 : -1)];
        break;
      case 'celebrate':
      case 'happy': {
        const w = alt(f) ? 1 : 0;
        arms = [
          { pts: [sL, [cx - 10, 16], [cx - 10.5 - w - reach * 0.5, 11 - w - reach * 0.75]], front: false },
          { pts: [sR, [cx + 10, 16], [cx + 10.5 + w + reach * 0.5, 11 - w - reach * 0.75]], front: false },
        ];
        break;
      }
      case 'think':
        arms = [down(-1), { pts: [sR, [cx + 10.5, 16 + by], [cx + 8, hy - 6 + alt(f)]], front: true }];
        break;
      case 'greet':
      case 'alert':
        arms = [down(-1), { pts: [sR, [cx + 11.5, 18 + by], [cx + 13 + (alt(f) ? 1 : -1), 11 + by]], front: true }];
        break;
      case 'work':
        arms = [
          { pts: [sL, [cx - 6, 23 + by + alt(f)]], front: true, afterLaptop: true },
          { pts: [sR, [cx + 6, 23 + by + alt(f + 1)]], front: true, afterLaptop: true },
        ];
        break;
      case 'worried':
        arms = [
          { pts: [sL, [cx - 9.5, 20 + by], [cx - 6.5, hy + 3]], front: true },
          { pts: [sR, [cx + 9.5, 20 + by], [cx + 6.5, hy + 3]], front: true },
        ];
        break;
      case 'eat':
        arms = [down(-1), { pts: [sR, [cx + 9, 21 + by], [cx + 3.5, hy + 5.5]], front: true, food: true }];
        break;
      case 'tickle':
        // se abraza la barriga muerto de risa
        arms = [
          { pts: [sL, [cx - 8.5, 24 + by], [cx - 3, 25 + by + alt(f)]], front: true },
          { pts: [sR, [cx + 8.5, 24 + by], [cx + 3, 25 + by + alt(f + 1)]], front: true },
        ];
        break;
      default:
        arms = P.clasp
          ? [ // manos juntas por delante, como el peluche colgado
              { pts: [sL, [cx - 7, 25 + by], [cx - 1.2, 29]], front: true },
              { pts: [sR, [cx + 7, 25 + by], [cx + 1.2, 29]], front: true },
            ]
          : [down(-1), down(1)];
    }

    const drawArm = (a) =>
      layer(g, K, (t) => {
        t.path(a.pts, P.fur, 2.2);
        const [hx, hyy] = a.pts[a.pts.length - 1];
        if (a.food) (P.fruit === 'fig' ? fig : banana)(t, hx - 1, hyy - 1);
        t.ellipse(hx, hyy, P.handR || 1.5, P.handR || 1.5, P.hands);
      });

    // Cola
    layer(g, K, (t) => P.tail(t, P, f, state, cx));

    // Piernas y pies
    layer(g, K, (t) => {
      const liftL = (walk || tickle) && alt(f) === 0 ? 1 : 0;
      const liftR = (walk || tickle) && alt(f) === 1 ? 1 : 0;
      t.rect(cx - 5, 26, 4, 4 - liftL, P.fur);
      t.rect(cx + 1, 26, 4, 4 - liftR, P.fur);
      t.ellipse(cx - 3.5, 30.6 - liftL, 3, 1.3, P.hands);
      t.ellipse(cx + 3.5, 30.6 - liftR, 3, 1.3, P.hands);
    });

    // Cuerpo
    layer(g, K, (t) => {
      t.ellipse(cx, P.bodyY + by, P.bodyRx, P.bodyRy, P.fur);
      t.ellipse(cx, P.bodyY + 1 + by, P.bodyRx - 2.5, P.bodyRy - 1.8, P.belly);
    });

    if (state === 'work') laptopFront(g, K, cx, 0);
    arms.filter((a) => !a.front).forEach(drawArm);

    // Orejas (capa propia, para que la cabeza las tape con su contorno)
    layer(g, K, (t) => {
      for (const s of [-1, 1]) {
        t.ellipse(cx + s * P.earX, hy + 0.5, P.earR[0], P.earR[1], P.fur);
        t.ellipse(cx + s * P.earX, hy + 0.5, P.earR[0] * 0.5, P.earR[1] * 0.6, P.earInner);
      }
    });

    // Cabeza y cara
    layer(g, K, (t) => {
      t.ellipse(cx, hy, P.headR[0], P.headR[1], P.fur);
      if (P.tuft) {
        t.ellipse(cx - 1.5, hy - P.headR[1] - 0.2, 1.3, 1.3, P.fur);
        t.ellipse(cx + 1.2, hy - P.headR[1] - 0.6, 1.2, 1.5, P.fur);
      }
      t.ellipse(cx - 4, hy - 4, 2.2, 1.1, P.furLight);
      P.drawFace(t, P, cx, hy);

      const ex = { open: P.eyeH, up: P.eyeH };
      const e = primateExpression(state, f, blink);
      const eyeTop = hy - (P.eyeH - 1);
      for (const x0 of [cx - 4, cx + 2]) {
        if (e.eyes === 'open' || e.eyes === 'up') {
          t.rect(x0, eyeTop, 2, ex[e.eyes], P.eye);
          t.set(e.eyes === 'up' ? x0 + 1 : x0, eyeTop, '#ffffff');
        } else if (e.eyes === 'closed') {
          t.rect(x0, hy + 1, 2, 1, P.eye);
        } else if (e.eyes === 'happy') {
          t.pixels([[x0, hy + 1], [x0 + 1, hy], [x0 + 2, hy + 1]].map(([x, y]) => [x0 < cx ? x : x - 1, y]), P.eye);
        } else if (e.eyes === 'squeeze') {
          // ojos apretados de risa: > <
          const [a, b] = x0 < cx ? [x0, x0 + 1] : [x0 + 1, x0];
          t.pixels([[a, hy - 1], [b, hy], [a, hy + 1]], P.eye);
        }
      }
      if (e.blush) t.pixels([[cx - 5, hy + 2], [cx - 4, hy + 2], [cx + 3, hy + 2], [cx + 4, hy + 2]], PROP.blush);
      if (e.brows) {
        t.pixels([[cx - 5, eyeTop - 1], [cx - 4, eyeTop - 1], [cx - 3, eyeTop - 2]], P.eye);
        t.pixels([[cx + 4, eyeTop - 1], [cx + 3, eyeTop - 1], [cx + 2, eyeTop - 2]], P.eye);
      }
      // nariz
      t.pixels([[cx - 1, hy + 3], [cx, hy + 3]], P.faceDark);
      // boca
      const my = hy + 5;
      if (e.mouth === 'smile') t.pixels([[cx - 2, my], [cx - 1, my + 1], [cx, my + 1], [cx + 1, my]], P.mouth);
      else if (e.mouth === 'open') { t.rect(cx - 1, my, 2, 2, P.mouth); }
      else if (e.mouth === 'laugh') {
        t.rect(cx - 2, my, 4, 2, P.mouth);
        t.pixels([[cx - 1, my + 1], [cx, my + 1]], PROP.tongue);
      }
      else if (e.mouth === 'frown') t.pixels([[cx - 2, my + 1], [cx - 1, my], [cx, my], [cx + 1, my + 1]], P.mouth);
      else t.pixels([[cx - 1, my], [cx, my]], P.mouth);
    });

    arms.filter((a) => a.front).forEach(drawArm);
    if (tickle && pose.feather) feather(g, cx - 7, 25.5 + alt(f), -1);
  }

  function curlyTail(t, P, f, state, cx) {
    const w = state === 'celebrate' || state === 'tickle' ? alt(f) * 2 : alt(f, 4) < 2 ? 0 : 1;
    t.path([[cx + 5, 29], [cx + 10, 29.5], [cx + 13 + w, 27], [cx + 13.5 + w, 23], [cx + 12 + w, 21], [cx + 10.5 + w, 22]], P.furDark, 2);
  }

  function shortTail(t, P, f, state, cx) {
    const w = state === 'celebrate' || state === 'walk' || state === 'tickle' ? alt(f) : 0;
    t.line(cx + 4, 28, cx + 7, 27 - w, P.furDark, 2);
  }

  function noTail() {}

  /** Cara gris con hocico claro, rodeada de pelo blanco y un mechón arriba (como el peluche). */
  function plushGibbonFace(t, P, cx, hy) {
    t.ellipse(cx, hy + 1.2, 6, 5.6, P.ring);
    t.ellipse(cx - 1, hy - 4.6, 2.4, 1.3, P.ring);
    t.ellipse(cx, hy + 1.8, 4.8, 4.9, P.face);
    t.ellipse(cx, hy + 4.4, 3.1, 2.1, P.faceLight);
  }

  function monoFace(t, P, cx, hy) {
    t.ellipse(cx - 2.6, hy + 0.3, 3.2, 3.0, P.face);
    t.ellipse(cx + 2.6, hy + 0.3, 3.2, 3.0, P.face);
    t.ellipse(cx, hy + 3.8, 5.2, 2.9, P.face);
  }

  function macaqueFace(t, P, cx, hy) {
    t.ellipse(cx, hy + 1.4, 5.6, 5.2, P.face);
    t.ellipse(cx, hy + 4.4, 3, 1.8, P.faceLight);
  }

  const MONO = {
    outline: '#2a1440', fur: '#7d44b8', furDark: '#5b2d8c', furLight: '#a678dc',
    belly: '#b48ae0', face: '#f2cfa4', faceDark: '#b9855a', earInner: '#f2a7c3',
    hands: '#f2cfa4', mouth: '#4a1c28', eye: '#1b1024',
    headY: 12, headR: [8.5, 7.3], earX: 8.8, earR: [2.6, 3.0], eyeH: 2,
    bodyY: 23.5, bodyRx: 7, bodyRy: 5.5, tuft: false, drawFace: monoFace, tail: curlyTail,
  };

  const PUNCH = {
    outline: '#3d2e24', fur: '#9c8571', furDark: '#7a6453', furLight: '#bfa992',
    belly: '#cdb8a1', face: '#f0a3a0', faceLight: '#f3aca8', faceDark: '#b96a66', earInner: '#e6a29c',
    hands: '#d99b8f', mouth: '#7a3434', eye: '#1e1410',
    headY: 13, headR: [8, 7], earX: 8.3, earR: [1.9, 2.3], eyeH: 3,
    bodyY: 24.5, bodyRx: 6, bodyRy: 5, tuft: true, drawFace: macaqueFace, tail: shortTail,
  };

  // Gibón dorado, inspirado en el peluche de endlessloop2: cara gris, mechón blanco, manos grises y juntas.
  const GIBON = {
    outline: '#5a3410', fur: '#f0a830', furDark: '#d4891c', furLight: '#f8c763', ring: '#f8f1e2',
    belly: '#f4b443', face: '#a5a9af', faceLight: '#bfc2c7', faceDark: '#6f737a', earInner: '#f8c763',
    hands: '#d9d7d1', mouth: '#4d5157', eye: '#1c1412',
    headY: 12, headR: [8, 7.3], earX: 8, earR: [1.8, 2.2], eyeH: 2,
    bodyY: 23.5, bodyRx: 6.4, bodyRy: 5.6, tuft: false, drawFace: plushGibbonFace, tail: noTail,
    reach: 4, walkArmsUp: true, fruit: 'fig', clasp: true, handR: 1.8,
  };

  // ───────────────────────── León marino (Reggie) ─────────────────────────
  // Sentado erguido y de frente, con la lengua afuera, ojos grandes y bigotes largos.
  const REGGIE = {
    outline: '#241a16', body: '#5b4a42', bodyDark: '#43362f', bodyLight: '#66544a', shine: '#9c8878',
    muzzle: '#8a7466', nose: '#1e1714', eye: '#120d0b', whisker: '#efe9dd', mouth: '#2a1d19',
  };

  function seaLionExpression(state, f, blink) {
    switch (state) {
      case 'celebrate': return { eyes: 'happy', mouth: alt(f) ? 'bark' : 'tongue' };
      case 'happy': case 'greet': return { eyes: 'happy', mouth: 'tongue' };
      case 'alert': return { eyes: 'open', mouth: 'bark' };
      case 'worried': return { eyes: 'open', brows: true, mouth: 'flat' };
      case 'think': return { eyes: blink ? 'closed' : 'up', mouth: 'flat' };
      case 'work': return { eyes: blink ? 'closed' : 'open', mouth: alt(f, 6) === 0 ? 'tongue' : 'flat' };
      case 'eat': return { eyes: 'happy', mouth: 'fish' };
      case 'tickle': return { eyes: 'squeeze', mouth: 'laugh' };
      case 'sleep': return { eyes: 'closed', mouth: 'flat' };
      // de vez en cuando saca la lengua, como Reggie
      default: return { eyes: blink ? 'closed' : 'open', mouth: alt(f, 8) < 3 ? 'tongue' : 'flat' };
    }
  }

  function fish(g, outline, x, y) {
    layer(g, outline, (t) => {
      t.ellipse(x + 2.5, y, 3, 1.3, '#9fb8cc');
      t.pixels([[x + 6, y - 1], [x + 6, y + 1], [x + 5, y]], '#7d98ae');
      t.set(x + 1, y - 0.5, '#1e2a33');
    });
  }

  function drawSeaLion(g, P, pose) {
    const { state, f, blink } = pose;
    const K = P.outline;
    const cx = 20;
    const walk = state === 'walk';
    const tickle = state === 'tickle';
    const by = state === 'sleep' ? 1 : walk || tickle ? alt(f) : (state === 'idle' || state === 'think') && alt(f, 4) >= 2 ? 1 : 0;
    const hy = 10 + by;
    const e = seaLionExpression(state, f, blink);

    // aletas traseras, abiertas a los lados
    layer(g, K, (t) => {
      t.ellipse(cx - 7, 30.6 - (walk && !alt(f) ? 1 : 0), 3.2, 1.2, P.bodyDark);
      t.ellipse(cx + 7, 30.6 - (walk && alt(f) ? 1 : 0), 3.2, 1.2, P.bodyDark);
    });
    // cuerpo: base ancha y cuello que se estrecha
    layer(g, K, (t) => {
      t.ellipse(cx, 25, 8, 6.4, P.body);
      t.ellipse(cx, 18 + by, 5.6, 6.2, P.body);
      t.ellipse(cx, 25.5, 5, 4.2, P.bodyLight);
      t.ellipse(cx - 3, 18 + by, 0.8, 2, P.shine);
    });
    if (state === 'work') laptopFront(g, K, cx, 0);
    // cabeza
    layer(g, K, (t) => {
      t.ellipse(cx, hy, 5.6, 5.2, P.body);
      t.pixels([[cx - 6, hy - 1], [cx + 5, hy - 1]], P.bodyDark); // orejitas
      t.ellipse(cx - 1.5, hy - 4, 1.8, 0.7, P.shine);
      t.ellipse(cx, hy + 3, 3.4, 2.3, P.muzzle);
      // ojos grandes y separados
      for (const x0 of [cx - 5, cx + 3]) {
        if (e.eyes === 'open' || e.eyes === 'up') {
          t.rect(x0, hy - 2, 2, 3, P.eye);
          t.set(e.eyes === 'up' ? x0 + 1 : x0, hy - 2, '#ffffff');
        } else if (e.eyes === 'closed') t.rect(x0, hy, 2, 1, P.eye);
        else if (e.eyes === 'happy') t.pixels([[x0, hy], [x0 + 1, hy - 1], [x0 + 2, hy]].map(([x, y]) => [x0 < cx ? x - 1 : x, y]), P.eye);
        else if (e.eyes === 'squeeze') {
          const [a, b] = x0 < cx ? [x0, x0 + 1] : [x0 + 1, x0];
          t.pixels([[a, hy - 2], [b, hy - 1], [a, hy]], P.eye);
        }
      }
      if (e.brows) t.pixels([[cx - 5, hy - 3], [cx - 4, hy - 4], [cx + 3, hy - 4], [cx + 4, hy - 3]], P.eye);
      // nariz
      t.rect(cx - 1, hy + 1, 2, 1, P.nose);
      t.pixels([[cx - 2, hy + 1], [cx + 1, hy + 1]], P.nose);
      // boca
      const my = hy + 3;
      if (e.mouth === 'tongue') {
        t.pixels([[cx - 1, my], [cx, my]], P.mouth);
        t.rect(cx - 1, my + 1, 2, 2, PROP.tongue);
      } else if (e.mouth === 'bark' || e.mouth === 'laugh') {
        t.rect(cx - 2, my, 4, 3, P.mouth);
        t.pixels([[cx - 2, my], [cx + 1, my]], '#f4efe6'); // colmillos
        t.pixels([[cx - 1, my + 2], [cx, my + 2]], PROP.tongue);
      } else if (e.mouth === 'fish') {
        t.pixels([[cx - 1, my], [cx, my]], P.mouth);
      } else t.pixels([[cx - 1, my + 1], [cx, my + 1]], P.mouth);
    });
    // bigotes largos (sin contorno, como pelitos)
    for (const s of [-1, 1]) {
      const x = s < 0 ? cx - 4 : cx + 3;
      g.line(x, hy + 2.6, x + s * 5, hy + 1.6, P.whisker, 1);
      g.line(x, hy + 4.4, x + s * 5, hy + 6.2, P.whisker, 1);
    }
    if (e.mouth === 'fish') fish(g, K, cx - 1, hy + 4.5);
    if (tickle) g.pixels([[cx - 5, hy + 2], [cx - 4, hy + 2], [cx + 3, hy + 2], [cx + 4, hy + 2]], PROP.blush);

    // aletas delanteras
    const sL = [cx - 4.5, 20 + by];
    const sR = [cx + 4.5, 20 + by];
    let flippers;
    switch (state) {
      case 'celebrate': // aplaude
        flippers = alt(f)
          ? [[sL, [cx - 3.5, 22 + by], [cx - 0.6, 20 + by]], [sR, [cx + 3.5, 22 + by], [cx + 0.6, 20 + by]]]
          : [[sL, [cx - 8, 21 + by], [cx - 7, 17 + by]], [sR, [cx + 8, 21 + by], [cx + 7, 17 + by]]];
        break;
      case 'greet':
      case 'alert':
        flippers = [[sL, [cx - 9, 25 + by], [cx - 12, 28]], [sR, [cx + 10, 17 + by], [cx + 11 + alt(f), 11 + by]]];
        break;
      case 'think':
        flippers = [[sL, [cx - 9, 25 + by], [cx - 12, 28]], [sR, [cx + 7, 18 + by], [cx + 3, hy + 6]]];
        break;
      case 'work':
        flippers = [[sL, [cx - 5, 23 + alt(f)]], [sR, [cx + 5, 23 + alt(f + 1)]]];
        break;
      case 'worried':
        flippers = [[sL, [cx - 8, 19 + by], [cx - 6, hy + 4]], [sR, [cx + 8, 19 + by], [cx + 6, hy + 4]]];
        break;
      case 'tickle':
        flippers = [[sL, [cx - 9, 22 - 3 * alt(f)], [cx - 12, 24 - 4 * alt(f)]], [sR, [cx + 9, 22 - 3 * alt(f + 1)], [cx + 12, 24 - 4 * alt(f + 1)]]];
        break;
      case 'walk':
        flippers = [[sL, [cx - 9, 25 + by], [cx - 12, 28 - alt(f)]], [sR, [cx + 9, 25 + by], [cx + 12, 28 - alt(f + 1)]]];
        break;
      default:
        flippers = [[sL, [cx - 9, 25 + by], [cx - 12, 28]], [sR, [cx + 9, 25 + by], [cx + 12, 28]]];
    }
    for (const pts of flippers) {
      layer(g, K, (t) => {
        t.path(pts, P.bodyDark, 2.4);
        const [x, y] = pts[pts.length - 1];
        t.ellipse(x, y, 1.6, 1.3, P.bodyDark);
      });
    }
    if (tickle && pose.feather) feather(g, cx - 7, 26 + alt(f), -1);
  }

  // ───────────────────────── Cuadrúpedos (miran a la derecha) ─────────────────────────
  function quadEyes(t, state, f, blink, x, y, eye) {
    const happy = state === 'celebrate' || state === 'happy' || (state === 'greet' && alt(f)) || state === 'eat' || state === 'tickle';
    const closed = state === 'sleep' || (blink && !happy) || (state === 'think' && alt(f, 4) === 0);
    if (happy) t.pixels([[x, y + 1], [x + 1, y], [x + 2, y + 1]], eye);
    else if (closed) t.rect(x, y + 1, 2, 1, eye);
    else {
      t.rect(x, y, 2, 2, eye);
      t.set(x + (state === 'think' ? 1 : 0), y, '#ffffff');
    }
    if (state === 'worried') t.pixels([[x - 1, y - 1], [x, y - 2], [x + 1, y - 2]], eye);
    if (state === 'tickle') t.pixels([[x, y + 2], [x + 1, y + 2]], PROP.blush);
  }

  function quadLegs(g, P, state, f, xs, top, len, w) {
    if (state === 'sleep') return;
    const walk = state === 'walk';
    layer(g, P.outline, (t) => {
      xs.forEach((x, i) => {
        const lift = walk && alt(i) === alt(f) ? 1 : state === 'tickle' && alt(i + f) ? 2 : 0;
        t.rect(x, top, w, len - lift, P.legs);
      });
    });
  }

  const CAPIBARA = {
    outline: '#3a2414', fur: '#a0703f', furDark: '#7a5230', furLight: '#c08d5a',
    legs: '#8a5e35', nose: '#3b2a1e', mouth: '#5a3a22', eye: '#1e140c',
  };

  function drawCapibara(g, P, pose) {
    const { state, f, blink } = pose;
    const K = P.outline;
    const walk = state === 'walk';
    const dy = state === 'sleep' ? 2 : 0;
    const bob = walk ? alt(f) : (state === 'idle' || state === 'think' || state === 'sleep') && alt(f, 4) >= 2 ? 1 : 0;
    const hb = state === 'alert' ? -1 : state === 'eat' || state === 'tickle' ? alt(f) : bob;
    const o = dy + hb;

    quadLegs(g, P, state, f, [8, 12, 21, 25], 27, 5, 3);
    if (state === 'work') {
      layer(g, K, (t) => t.line(26, 28, 29 + alt(f), 29 - alt(f), P.legs, 2.5));
    }
    layer(g, K, (t) => {
      t.ellipse(17, 22.5 + dy, 11.5, 6.5, P.fur);
      t.ellipse(12, 19 + dy, 5, 1.3, P.furLight);
      t.ellipse(17, 27 + dy, 8, 1.4, P.furDark);
    });
    if (state === 'work') laptopSide(g, K, 29);
    // oreja
    layer(g, K, (t) => t.ellipse(25.5, 13.4 + o, 1.6, 1.6, P.furDark));
    // cabeza
    layer(g, K, (t) => {
      t.ellipse(27.5, 17.5 + o, 5.5, 4.8, P.fur);
      t.rect(28, 13 + o, 8, 8, P.fur);
      t.set(35, 13 + o, null);
      t.set(35, 20 + o, null);
      t.ellipse(26, 15 + o, 2, 0.9, P.furLight);
      t.rect(34, 15 + o, 2, 1, P.nose);
      quadEyes(t, state, f, blink, 28, 15 + o, P.eye);
      if (state === 'celebrate' || state === 'alert' || state === 'tickle') t.rect(32, 19 + o, 3, 1, P.mouth);
      else t.pixels([[33, 19 + o], [34, 19 + o]], P.mouth);
      if (state === 'eat') {
        t.line(34, 19 + o, 38, 21 + o, PROP.grass, 1);
        t.line(35, 19 + o, 38, 17 + o, PROP.grassDark, 1);
      }
    });
    if (state === 'celebrate') {
      layer(g, K, (t) => {
        t.ellipse(30, 10.3 + o, 2.3, 1.9, PROP.orange);
        t.set(30, 8 + o, PROP.grass);
      });
    }
    if (state === 'worried') g.pixels([[24, 11 + o], [24, 12 + o]], PROP.sweat);
    if (state === 'tickle' && pose.feather) feather(g, 16, 28 + alt(f), -1);
  }

  const SALCHICHA = {
    outline: '#2e170a', fur: '#8a4a22', furDark: '#5e2f14', furLight: '#b0693a',
    chest: '#c48a5a', legs: '#6e3a1a', ear: '#5e2f14', nose: '#1e120c', mouth: '#3a1d0c', eye: '#1e120c',
  };

  function drawSalchicha(g, P, pose) {
    const { state, f, blink } = pose;
    const K = P.outline;
    const walk = state === 'walk';
    const dy = state === 'sleep' ? 3 : 0;
    const bob = walk ? alt(f) : (state === 'idle' || state === 'think' || state === 'sleep') && alt(f, 4) >= 2 ? 1 : 0;
    const hb = state === 'alert' ? -1 : state === 'eat' || state === 'tickle' ? alt(f) : bob;
    const o = dy + hb;

    // cola
    const wag = state === 'celebrate' || state === 'happy' || state === 'greet' || state === 'tickle'
      ? (alt(f) ? 2 : -2)
      : state === 'worried' || state === 'sleep' ? 3 : alt(f, 4) < 2 ? 0 : 1;
    layer(g, K, (t) => t.line(5, 21 + dy, 2 + Math.max(wag, -1), 16 + dy + Math.max(0, wag), P.fur, 2));

    quadLegs(g, P, state, f, [6, 9, 23, 26], 26, 6, 2);
    if (state === 'work') {
      layer(g, K, (t) => t.line(27, 27, 30 + alt(f), 28 - alt(f), P.legs, 2));
    }
    layer(g, K, (t) => {
      t.ellipse(16.5, 22.5 + dy, 12.5, 4.8, P.fur);
      t.ellipse(14, 19.5 + dy, 7, 1.1, P.furLight);
      t.ellipse(25.5, 24.5 + dy, 3.2, 2.4, P.chest);
    });
    if (state === 'work') laptopSide(g, K, 29);
    // cabeza
    layer(g, K, (t) => {
      t.ellipse(30.5, 16.8 + o, 4.6, 4.2, P.fur);
      t.ellipse(34.5, 19 + o, 3.6, 2.1, P.fur);
      t.ellipse(29.5, 14 + o, 1.8, 0.8, P.furLight);
      t.rect(36, 18 + o, 2, 1, P.nose);
      t.set(37, 19 + o, P.nose);
      quadEyes(t, state, f, blink, 31, 15 + o, P.eye);
      if (state === 'celebrate' || state === 'alert' || state === 'tickle') t.rect(34, 20 + o, 3, 1, P.mouth);
      else t.pixels([[34, 20 + o], [35, 20 + o]], P.mouth);
    });
    if (state === 'celebrate' || state === 'tickle') g.pixels([[35, 21 + o], [35, 22 + o]], PROP.tongue);
    // oreja: caída normalmente, levantada en alerta
    layer(g, K, (t) => {
      if (state === 'alert') t.ellipse(28, 12.5 + o, 1.6, 2.6, P.ear);
      else t.ellipse(28.3, 18.5 + o + (state === 'worried' ? 1 : 0), 2.1, 3.8, P.ear);
    });
    if (state === 'eat') {
      layer(g, K, (t) => {
        t.rect(34, 22 + o, 4, 1, PROP.bone);
        t.pixels([[34, 21 + o], [34, 23 + o], [37, 21 + o], [37, 23 + o]], PROP.bone);
      });
    }
    if (state === 'worried') g.pixels([[27, 10 + o], [27, 11 + o]], PROP.sweat);
    if (state === 'tickle' && pose.feather) feather(g, 16, 26.5 + alt(f), -1);
  }

  // ───────────────────────── Catálogo ─────────────────────────
  // Cada mascota tiene textos en inglés (en) y español (es). La extensión elige el idioma.
  const PETS = {
    gibbon: {
      label: { en: 'Golden gibbon', es: 'Gibón dorado' }, emoji: '🧸', defaultName: 'Mango',
      food: { en: 'fig', es: 'higo' },
      draw: (g, pose) => drawPrimate(g, GIBON, pose),
      phrases: {
        en: {
          greet: ['Ooo-ooo!', 'Hi! *sings*'],
          think: ['Hmm…', '*hangs around thinking*'],
          work: ['Long arms, tiny keyboard!', 'Typing in style'],
          celebrate: ['Ooo-ooo-whaaa! ♪', 'Whoop whoop!', '*sings with joy*'],
          worried: ['Oo…?', 'Uh-oh, something broke'],
          alert: ['Ooooo! You\'re needed!', 'Hey, hey!'],
          eat: ['Yum, a fig!', 'What a tasty fig'],
          happy: ['Oo!', '♪♫'],
          fixed: ['Fixed! ♪'],
          tickle: ['Hehe, oo!', 'Not there, haha!'],
          tickleMore: ['Oo-ha-ha-ha!', 'My long arms can\'t stop you!'],
          tickleMax: ['HAHA-OOO! Stop!'],
          tickleFlee: ['Off to the branches!'],
        },
        es: {
          greet: ['¡Uuu-uuu!', '¡Hola! *canta*'],
          think: ['Mmm…', '*se cuelga a pensar*'],
          work: ['¡Brazos largos, teclado corto!', 'Tecleo con estilo'],
          celebrate: ['¡Uuu-uuu-uaaa! ♪', '¡Whoop whoop!', '*canta de alegría*'],
          worried: ['¿Uu…?', 'Uy, algo falló'],
          alert: ['¡Uuuuu! ¡Te llaman!', '¡Ey, ey!'],
          eat: ['¡Ñam, higo!', 'Qué rico higo'],
          happy: ['¡Uu!', '♪♫'],
          fixed: ['¡Arreglado! ♪'],
          tickle: ['¡Jiji, uu!', '¡Ahí no, jaja!'],
          tickleMore: ['¡Uu-ja-ja-ja!', '¡Mis brazos no alcanzan a defenderme!'],
          tickleMax: ['¡JAJA-UUU! ¡Basta!'],
          tickleFlee: ['¡Me voy a las ramas!'],
        },
      },
    },
    monkey: {
      label: { en: 'Purple monkey', es: 'Mono morado' }, emoji: '🐒', defaultName: 'Momo',
      food: { en: 'banana', es: 'plátano' },
      draw: (g, pose) => drawPrimate(g, MONO, pose),
      phrases: {
        en: {
          greet: ['Ooh ooh ah ah!', 'Hi, boss!', 'Shall we code?'],
          think: ['Hmm…', 'Let me think…'],
          work: ['Typing time!', 'Let\'s get to work', 'Tap, tap, tap…'],
          celebrate: ['All done, boss!', 'Ooh ooh ah ah!', 'Banana time!'],
          worried: ['Uh-oh… something failed', 'Oops!', 'That didn\'t go well…'],
          alert: ['Psst! You\'re needed', 'Over here, over here!'],
          eat: ['Yum, banana!', 'Thanks!'],
          happy: ['Hee hee!', 'Ooh ah!', 'Nicely saved!'],
          fixed: ['Fixed!', 'No more errors!'],
          tickle: ['Hee hee hee!', 'Ooh ooh hee hee!', 'Not there, hehe!'],
          tickleMore: ['Hahaha, stop!', 'Ooh ooh HA HA!', 'No tickles, haha!'],
          tickleMax: ['HAHAHA! Stop, stop!', 'I give up, hahaha!'],
          tickleFlee: ['No more, haha!', 'I\'m out of here! Ooh ooh!'],
        },
        es: {
          greet: ['¡Uh uh ah ah!', '¡Hola, jefe!', '¿Programamos?'],
          think: ['Mmm…', 'Déjame pensar…'],
          work: ['¡A teclear!', 'Manos a la obra', 'Tecleo, tecleo…'],
          celebrate: ['¡Listo, jefe!', '¡Uh uh ah ah!', '¡Hora del plátano!'],
          worried: ['Uy… algo falló', '¡Ups!', 'Eso no salió bien…'],
          alert: ['¡Psst! Te necesitan', '¡Aquí, aquí!'],
          eat: ['¡Ñam, plátano!', '¡Gracias!'],
          happy: ['¡Ji ji!', '¡Uh ah!', '¡Bien guardado!'],
          fixed: ['¡Arreglado!', '¡Sin errores!'],
          tickle: ['¡Jijiji!', '¡Uh uh ji ji!', '¡Ahí no, jeje!'],
          tickleMore: ['¡Jajaja, para!', '¡Uh uh JA JA!', '¡Cosquillas no, jaja!'],
          tickleMax: ['¡JAJAJA! ¡Basta, basta!', '¡Me rindo, jajaja!'],
          tickleFlee: ['¡Ya no más, jaja!', '¡Me escapo! ¡Uh uh!'],
        },
      },
    },
    punch: {
      label: { en: 'Punch (Japanese macaque)', es: 'Punch (macaco japonés)' }, emoji: '🐵', defaultName: 'Punch',
      food: { en: 'banana', es: 'plátano' },
      draw: (g, pose) => drawPrimate(g, PUNCH, pose),
      phrases: {
        en: {
          greet: ['Kii!', 'Hi!'],
          think: ['Kii…?', 'Hmm…'],
          work: ['I\'m helping!', 'Tap tap tap'],
          celebrate: ['Kii kii!', 'We did it!'],
          worried: ['Kii…?', 'Something went wrong…'],
          alert: ['Hey! You\'re needed', 'Kii! Look!'],
          eat: ['Nom nom', 'Yummy!'],
          happy: ['Kii!', '♪'],
          fixed: ['Fixed!'],
          tickle: ['Kikiki!', 'Kii, hehe!'],
          tickleMore: ['Kii kii kii!', 'Hahaha, kii!'],
          tickleMax: ['KIIII, hahaha!'],
          tickleFlee: ['Kii! *runs away*'],
        },
        es: {
          greet: ['¡Kii!', '¡Hola!'],
          think: ['¿Kii…?', 'Mmm…'],
          work: ['¡Ayudo!', 'Tap tap tap'],
          celebrate: ['¡Kii kii!', '¡Lo logramos!'],
          worried: ['¿Kii…?', 'Algo salió mal…'],
          alert: ['¡Ey! Te llaman', '¡Kii! ¡Mira!'],
          eat: ['Ñam ñam', '¡Rico!'],
          happy: ['¡Kii!', '♪'],
          fixed: ['¡Arreglado!'],
          tickle: ['¡Kikiki!', '¡Kii, jiji!'],
          tickleMore: ['¡Kii kii kii!', '¡Jajaja, kii!'],
          tickleMax: ['¡KIIII, jajaja!'],
          tickleFlee: ['¡Kii! *sale corriendo*'],
        },
      },
    },
    reggie: {
      label: { en: 'Reggie (sea lion)', es: 'Reggie (león marino)' }, emoji: '🦭', defaultName: 'Reggie',
      food: { en: 'fish', es: 'pescado' },
      draw: (g, pose) => drawSeaLion(g, REGGIE, pose),
      phrases: {
        en: {
          greet: ['Arf arf!', '*sticks its tongue out*', 'Hello, hello!'],
          think: ['Arf…?', '*twitches whiskers*'],
          work: ['Flipper-coding!', 'Typing with flippers'],
          celebrate: ['ARF ARF! *claps*', 'Bravo! *claps its flippers*'],
          worried: ['Arf…?', 'Uh-oh… something went wrong'],
          alert: ['ARF! You\'re needed!', 'Arf, arf, arf!'],
          eat: ['Fishy! Nom', 'Thanks! Arf'],
          happy: ['Arf!', '*sticks its tongue out*'],
          fixed: ['Fixed! *claps*'],
          tickle: ['Arf-hehehe!', 'My whiskers, haha!'],
          tickleMore: ['Arf-hahaha!', '*rolls around*'],
          tickleMax: ['ARF ARF, HAHAHA!'],
          tickleFlee: ['I\'m off to the water!'],
        },
        es: {
          greet: ['¡Arf arf!', '*saca la lengüita*', '¡Hola, hola!'],
          think: ['¿Arf…?', '*mueve los bigotes*'],
          work: ['¡Aleteando código!', 'Tecleo con aletas'],
          celebrate: ['¡ARF ARF! *aplaude*', '¡Bravo! *aplaude con las aletas*'],
          worried: ['¿Arf…?', 'Uy… algo salió mal'],
          alert: ['¡ARF! ¡Te llaman!', '¡Arf, arf, arf!'],
          eat: ['¡Pescadito! Ñam', '¡Gracias! Arf'],
          happy: ['¡Arf!', '*saca la lengua*'],
          fixed: ['¡Arreglado! *aplaude*'],
          tickle: ['¡Arf-jijiji!', '¡Mis bigotes, jaja!'],
          tickleMore: ['¡Arf-jajaja!', '*se revuelca*'],
          tickleMax: ['¡ARF ARF, JAJAJA!'],
          tickleFlee: ['¡Me voy al agua!'],
        },
      },
    },
    capybara: {
      label: { en: 'Capybara', es: 'Capibara' }, emoji: '🍊', defaultName: 'Capi',
      food: { en: 'grass', es: 'pastito' },
      draw: (g, pose) => drawCapibara(g, CAPIBARA, pose),
      phrases: {
        en: {
          greet: ['Hey, no rush', 'Hello…'],
          think: ['Hmm…', 'Easy does it…'],
          work: ['Slow and steady', 'Working in zen mode'],
          celebrate: ['All good, all zen', 'Done!'],
          worried: ['Easy… breathe', 'It\'s okay…'],
          alert: ['Psst, you\'re needed', 'Hey…'],
          eat: ['Mmm, grass', 'So tasty…'],
          happy: ['So peaceful', 'Nice…'],
          fixed: ['Fixed, calmly'],
          tickle: ['Hehe… tickly', 'Hihi…'],
          tickleMore: ['Hehehe… that\'s nice', 'Haha… keep going'],
          tickleMax: ['Hahaha… okay, okay'],
          tickleFlee: ['Off to my puddle…'],
        },
        es: {
          greet: ['Hola, tranqui', 'Buenas…'],
          think: ['Mmm…', 'Con calma…'],
          work: ['Sin prisa, sin pausa', 'Trabajando zen'],
          celebrate: ['Todo bien, todo zen', '¡Listo!'],
          worried: ['Calma… respira', 'No pasa nada…'],
          alert: ['Psst, te necesitan', 'Oye…'],
          eat: ['Ñam, pastito', 'Qué rico…'],
          happy: ['Qué paz', 'Bien…'],
          fixed: ['Arreglado, con calma'],
          tickle: ['Jeje… cosquillitas', 'Jiji…'],
          tickleMore: ['Jejeje… qué rico', 'Jaja… sigue'],
          tickleMax: ['Jajaja… ok, ya, ya'],
          tickleFlee: ['Me voy a mi charco…'],
        },
      },
    },
    dachshund: {
      label: { en: 'Dachshund', es: 'Perro salchicha' }, emoji: '🐕', defaultName: 'Salchi',
      food: { en: 'bone', es: 'hueso' },
      draw: (g, pose) => drawSalchicha(g, SALCHICHA, pose),
      phrases: {
        en: {
          greet: ['Woof!', 'Hi, hi!'],
          think: ['Woof…?', 'Hmm…'],
          work: ['Sniff sniff!', 'Sniffing the code'],
          celebrate: ['Woof woof!', 'Good job!'],
          worried: ['Awooo…', 'Something smells off…'],
          alert: ['Woof! You\'re needed!', 'Woof!'],
          eat: ['A bone!', 'Nom!'],
          happy: ['Woof!', '*wags its tail*'],
          fixed: ['Fixed!'],
          tickle: ['Woof, hehe!', '*wags its little tail*'],
          tickleMore: ['*kicks a little paw*', 'Haha, woof!'],
          tickleMax: ['Woof woof, HAHAHA!'],
          tickleFlee: ['I\'m escaping, woof!'],
        },
        es: {
          greet: ['¡Guau!', '¡Hola, hola!'],
          think: ['¿Guau…?', 'Mmm…'],
          work: ['¡Ñiqui ñiqui!', 'Olfateando el código'],
          celebrate: ['¡Guau guau!', '¡Buen trabajo!'],
          worried: ['Auuu…', 'Algo huele mal…'],
          alert: ['¡Guau! ¡Te llaman!', '¡Guau!'],
          eat: ['¡Hueso!', '¡Ñam!'],
          happy: ['¡Guau!', '*mueve la cola*'],
          fixed: ['¡Arreglado!'],
          tickle: ['¡Guau, jiji!', '*mueve la colita*'],
          tickleMore: ['*patalea con la patita*', '¡Jaja, guau!'],
          tickleMax: ['¡Guau guau, JAJAJA!'],
          tickleFlee: ['¡Me escapo, guau!'],
        },
      },
    },
  };

  const DEFAULT_PET = 'gibbon';
  // Ids antiguos (en español) que siguen funcionando.
  const ALIASES = { gibon: 'gibbon', mono: 'monkey', capibara: 'capybara', salchicha: 'dachshund' };

  /** Normaliza un id (acepta los antiguos); devuelve DEFAULT_PET si no existe. */
  function petId(id) {
    const key = String(id || '').toLowerCase().trim();
    const resolved = ALIASES[key] || key;
    return PETS[resolved] ? resolved : DEFAULT_PET;
  }

  const STATES = ['idle', 'walk', 'think', 'work', 'celebrate', 'happy', 'worried', 'alert', 'greet', 'eat', 'tickle', 'sleep'];

  function render(id, pose) {
    const pet = PETS[petId(id)];
    const g = new Grid();
    pet.draw(g, { state: 'idle', f: 0, blink: false, ...pose });
    return g;
  }

  /** Pinta la cuadrícula en un canvas 2D, escalada y opcionalmente espejada. */
  function paint(ctx, grid, scale, flip) {
    ctx.clearRect(0, 0, grid.w * scale, grid.h * scale);
    for (let y = 0; y < grid.h; y++) {
      for (let x = 0; x < grid.w; x++) {
        const c = grid.px[y * grid.w + x];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect((flip ? grid.w - 1 - x : x) * scale, y * scale, scale, scale);
      }
    }
  }

  return { W, H, Grid, PETS, DEFAULT_PET, ALIASES, petId, STATES, render, paint };
});
