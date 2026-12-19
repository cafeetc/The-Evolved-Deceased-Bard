interface Vacuole {
  age: number;
  ang: number;
}

export interface Bacillus {
  x: number;
  y: number;
  a: number;
  v: number;
  run: number;
  ph: number;
  ty: number;
  age: number;
  div: number;
  inf: number;
  plas: number;
  dead: boolean;
}

export interface Ciliate {
  x: number;
  y: number;
  a: number;
  v: number;
  vac: Vacuole[];
  ph: number;
  cv: number;
  run: number;
  full?: number;
}

export interface Amoeba {
  x: number;
  y: number;
  a: number;
  ph: number;
  eng: number;
  tid: number | null;
  vac: Vacuole[];
}

export interface Phage {
  x: number;
  y: number;
  a: number;
  v: number;
  t: number;
}

interface Pilus {
  a: Bacillus;
  b: Bacillus;
  t: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}

export interface FaunaState {
  bac: Bacillus[];
  cil: Ciliate[];
  amo: Amoeba[];
  phg: Phage[];
  pili: Pilus[];
  burst: BurstParticle[];
  nextWave: number;
  nextImm: number;
  pairT: number;
  lastNarr: number;
  narrKeys: Record<string, number>;
}

export function createFaunaState(): FaunaState {
  return {
    bac: [],
    cil: [],
    amo: [],
    phg: [],
    pili: [],
    burst: [],
    nextWave: 6,
    nextImm: 0,
    pairT: 0,
    lastNarr: -99,
    narrKeys: {},
  };
}

function newBac(x: number, y: number): Bacillus {
  return {
    x,
    y,
    a: Math.random() * 6.283,
    v: 14 + Math.random() * 26,
    run: Math.random(),
    ph: Math.random() * 6.283,
    ty: (Math.random() * 3) | 0,
    age: Math.random() * 12,
    div: 0,
    inf: -1,
    plas: 0,
    dead: false,
  };
}

export interface PaperBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAPER_PAD = 14;

function clampPointToPaper(o: { x: number; y: number }, b: PaperBounds, pad = PAPER_PAD): void {
  const minX = b.x + pad;
  const maxX = Math.max(minX, b.x + b.w - pad);
  const minY = b.y + pad;
  const maxY = Math.max(minY, b.y + b.h - pad);
  if (o.x < minX) o.x = minX;
  else if (o.x > maxX) o.x = maxX;
  if (o.y < minY) o.y = minY;
  else if (o.y > maxY) o.y = maxY;
}

export function seedFauna(fs: FaunaState, bounds: PaperBounds): void {
  fs.bac.length = 0;
  fs.cil.length = 0;
  fs.amo.length = 0;
  fs.phg.length = 0;
  fs.pili.length = 0;
  fs.burst.length = 0;
  const minX = bounds.x + PAPER_PAD;
  const minY = bounds.y + PAPER_PAD;
  const spanX = Math.max(10, bounds.w - PAPER_PAD * 2);
  const spanY = Math.max(10, bounds.h - PAPER_PAD * 2);
  for (let i = 0; i < 64; i++) {
    fs.bac.push(newBac(minX + Math.random() * spanX, minY + Math.random() * spanY));
  }
  for (let i = 0; i < 5; i++) {
    fs.cil.push({
      x: minX + Math.random() * spanX,
      y: minY + Math.random() * spanY,
      a: Math.random() * 6.283,
      v: 32 + Math.random() * 14,
      vac: [],
      ph: Math.random() * 6.283,
      cv: Math.random() * 4,
      run: 0,
    });
  }
  for (let i = 0; i < 2; i++) {
    fs.amo.push({
      x: minX + Math.random() * spanX,
      y: minY + Math.random() * spanY,
      a: Math.random() * 6.283,
      ph: Math.random() * 6.283,
      eng: 0,
      tid: null,
      vac: [],
    });
  }
}

const inkColor = (al: number) => `rgba(58,52,40,${al})`;
const rot = (x: number, y: number, c: number, s: number): [number, number] => [
  x * c - y * s,
  x * s + y * c,
];

export function drawBioCell(
  cx: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
  e: number,
  vx: number,
  vy: number,
  hs: number,
  sp: number,
  tt: number,
  spore: boolean,
  tintHue?: number,
  fitness = 0.6,
  mit = 0,
): void {
  const cls = hs % 7;
  const breath = 1 + 0.07 * Math.sin(tt * (2.6 + (hs % 5) * 0.4) + (hs % 13));
  const r = px * 0.68 * breath;
  const hd = sp > 0.05 ? Math.atan2(vy, vx) : ((hs >> 6) % 628) / 100;
  const hue = typeof tintHue === 'number' ? Math.round(((tintHue % 360) + 360) % 360) : hs % 360;
  const fitGlow = Math.min(1, Math.max(0.15, fitness * 0.72));

  // Translucent stained cytoplasm wash (Lenia / phase-contrast microscopy feel)
  if (!spore) {
    cx.fillStyle = `hsla(${hue},76%,48%,${(0.08 + fitGlow * 0.14).toFixed(3)})`;
    cx.beginPath();
    cx.ellipse(x, y, r * 1.18, r * 0.92, hd, 0, 6.283);
    cx.fill();
  }

  cx.lineWidth = spore ? 1.5 : cls < 2 ? 1.25 : 0.85;
  cx.strokeStyle = spore
    ? `hsla(${hue},55%,28%,0.62)`
    : `hsla(${hue},64%,32%,${(0.26 + 0.18 * Math.min(1, e / 2)).toFixed(3)})`;
  cx.beginPath();
  cx.ellipse(x, y, r * 1.1, r * (spore ? 1.1 : 0.82), hd, 0, 6.283);
  cx.stroke();

  if (spore) {
    // Dormant endospore with warm amber inner core
    cx.fillStyle = `hsla(${(hue + 28) % 360},72%,46%,0.38)`;
    cx.beginPath();
    cx.arc(x, y, Math.max(1.4, px * 0.24), 0, 6.283);
    cx.fill();
    cx.fillStyle = 'rgba(34,26,18,0.6)';
    cx.beginPath();
    cx.arc(x, y, Math.max(0.9, px * 0.11), 0, 6.283);
    cx.fill();
    return;
  }

  // Luminous internal nucleus (splits cleanly during mitosis!)
  const ph = tt * 1.1 + (hs % 100) * 0.1;
  const nx = Math.cos(ph) * r * 0.22;
  const ny = Math.sin(ph * 1.3) * r * 0.16;
  const nucSep = mit * r * 0.48;
  cx.fillStyle = `hsla(${(hue + 145) % 360},78%,44%,${(0.45 + fitGlow * 0.35).toFixed(3)})`;
  cx.beginPath();
  cx.arc(x + nx + nucSep, y + ny, Math.max(1.1, px * 0.13), 0, 6.283);
  if (mit > 0.08) {
    cx.arc(x + nx - nucSep, y + ny, Math.max(1.1, px * 0.13), 0, 6.283);
  }
  cx.fill();

  // Pulsing ATP vacuole speck on high-energy / high-fitness cells
  if (e > 1.05 || fitness > 0.65) {
    const vxOff = Math.cos(ph * 0.8 + 2.4) * r * 0.45;
    const vyOff = Math.sin(ph * 1.1 + 1.9) * r * 0.34;
    cx.fillStyle = `hsla(${(hue + 48) % 360},88%,54%,${(0.45 + 0.3 * Math.sin(tt * 5 + hs)).toFixed(3)})`;
    cx.beginPath();
    cx.arc(x + vxOff, y + vyOff, Math.max(0.9, px * 0.085), 0, 6.283);
    cx.fill();
  }

  if (cls < 4) {
    const act = Math.min(1, 0.3 + sp * 0.9);
    const L = px * (1.35 + 0.85 * (cls & 1));
    const w = tt * (10 + cls * 2) + (hs % 17);
    const bx = x - Math.cos(hd) * r;
    const by = y - Math.sin(hd) * r;
    cx.strokeStyle = `hsla(${hue},58%,30%,0.48)`;
    cx.lineWidth = 0.85;
    cx.beginPath();
    cx.moveTo(bx, by);
    for (let i = 1; i <= 6; i++) {
      const s = i / 6;
      const off = Math.sin(w - i * 1.1) * px * 0.34 * act * s;
      cx.lineTo(
        bx - Math.cos(hd) * L * s - Math.sin(hd) * off,
        by - Math.sin(hd) * L * s + Math.cos(hd) * off,
      );
    }
    cx.stroke();
  } else if (cls === 4) {
    cx.strokeStyle = `hsla(${hue},62%,32%,0.42)`;
    cx.lineWidth = 0.75;
    cx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      const w = Math.sin(tt * 15 + i * 0.8) * 0.38;
      cx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.82);
      cx.lineTo(x + Math.cos(a + w) * (r + px * 0.38), y + Math.sin(a + w) * (r * 0.82 + px * 0.32));
    }
    cx.stroke();
  }
}

function drawBac(cx: CanvasRenderingContext2D, b: Bacillus, tt: number): void {
  const L = (b.ty === 0 ? 3.2 : b.ty === 1 ? 2.2 : 4.2) * (1 + (b.inf > 0 ? Math.min(0.5, b.inf / 12) : 0));
  const s = 1 + b.div * 0.9;
  const ca = Math.cos(b.a);
  const sa = Math.sin(b.a);
  cx.fillStyle =
    b.inf >= 0
      ? 'rgba(214,116,42,.52)'
      : b.plas
        ? 'rgba(136,76,184,.44)'
        : b.ty === 0
          ? 'rgba(34,158,128,.40)'
          : b.ty === 1
            ? 'rgba(66,162,92,.40)'
            : 'rgba(46,136,168,.40)';
  cx.strokeStyle = b.inf >= 0 ? 'rgba(148,58,24,.68)' : inkColor(0.56);
  cx.lineWidth = 1;
  cx.beginPath();
  cx.ellipse(b.x, b.y, L * s, L * 0.5 + (b.ty === 2 ? 0.5 : 0), b.a, 0, 6.283);
  cx.fill();
  cx.stroke();
  if (b.div > 0.45) {
    cx.beginPath();
    cx.moveTo(b.x - sa * L * 0.5, b.y + ca * L * 0.5);
    cx.lineTo(b.x + sa * L * 0.5, b.y - ca * L * 0.5);
    cx.stroke();
  }
  cx.strokeStyle = inkColor(0.6);
  cx.lineWidth = 0.6;
  cx.beginPath();
  for (const o of b.div > 0.2 ? [-0.5, 0.5] : [0]) {
    const px = b.x + ca * L * o * s;
    const py = b.y + sa * L * o * s;
    cx.moveTo(px - ca * L * 0.5, py - sa * L * 0.5);
    cx.bezierCurveTo(
      px - sa * L * 0.5,
      py + ca * L * 0.5,
      px + sa * L * 0.3,
      py - ca * L * 0.4,
      px + ca * L * 0.5,
      py + sa * L * 0.4,
    );
  }
  cx.stroke();
  if (b.plas) {
    cx.beginPath();
    cx.arc(b.x + sa * L * 0.2, b.y - ca * L * 0.2, 1, 0, 6.283);
    cx.strokeStyle = 'rgba(120,60,150,.8)';
    cx.stroke();
  }
  if (b.inf < 0) {
    cx.strokeStyle = inkColor(0.45);
    cx.lineWidth = 0.7;
    cx.beginPath();
    const bx = b.x - ca * L * s;
    const by = b.y - sa * L * s;
    cx.moveTo(bx, by);
    for (let i = 1; i <= 6; i++) {
      const q = i / 6;
      const off = Math.sin(tt * 16 - i * 1.2 + b.ph) * 2.2 * q;
      cx.lineTo(bx - ca * 7 * q - sa * off, by - sa * 7 * q + ca * off);
    }
    cx.stroke();
  }
}

function drawPhage(cx: CanvasRenderingContext2D, x: number, y: number, a: number, att: boolean): void {
  const c = Math.cos(a);
  const s = Math.sin(a);
  cx.strokeStyle = inkColor(0.8);
  cx.lineWidth = 0.8;
  cx.beginPath();
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * 6.283;
    const p = rot(Math.cos(t) * 2.2, Math.sin(t) * 2.2, c, s);
    cx.lineTo(x + p[0], y + p[1]);
  }
  cx.closePath();
  cx.stroke();
  const t0 = rot(2.2, 0, c, s);
  const t1 = rot(7, 0, c, s);
  cx.beginPath();
  cx.moveTo(x + t0[0], y + t0[1]);
  cx.lineTo(x + t1[0], y + t1[1]);
  for (const k of [-1, 1]) {
    const f = rot(7 + (att ? 0 : 1.5), k * (att ? 3 : 2.2), c, s);
    cx.moveTo(x + t1[0], y + t1[1]);
    cx.lineTo(x + f[0], y + f[1]);
  }
  cx.stroke();
}

function drawCil(cx: CanvasRenderingContext2D, c: Ciliate, tt: number): void {
  const rx = 15;
  const ry = 6.5;
  const ca = Math.cos(c.a);
  const sa = Math.sin(c.a);
  const W2 = (px: number, py: number): [number, number] => {
    const p = rot(px, py, ca, sa);
    return [c.x + p[0], c.y + p[1]];
  };
  cx.fillStyle = 'rgba(42,158,142,.26)';
  cx.strokeStyle = 'rgba(26,96,88,.66)';
  cx.lineWidth = 1;
  cx.beginPath();
  cx.ellipse(c.x, c.y, rx, ry, c.a, 0, 6.283);
  cx.fill();
  cx.stroke();
  cx.lineWidth = 0.6;
  cx.strokeStyle = inkColor(0.4);
  cx.beginPath();
  for (let k = 0; k < 26; k++) {
    const t = (k / 26) * 6.283;
    const ex = Math.cos(t) * rx;
    const ey = Math.sin(t) * ry;
    const l = 3.2 + Math.sin(tt * 18 - k * 0.7) * 1.4;
    const nx = Math.cos(t) * l * 0.8 + Math.sin(tt * 18 - k * 0.7) * 0.8;
    const ny = Math.sin(t) * l;
    const a = W2(ex, ey);
    const b = W2(ex + nx, ey + ny);
    cx.moveTo(a[0], a[1]);
    cx.lineTo(b[0], b[1]);
  }
  cx.stroke();
  cx.strokeStyle = inkColor(0.5);
  cx.beginPath();
  const g0 = W2(9, -ry * 0.3);
  const g1 = W2(2, ry * 0.55);
  const gc = W2(5, ry * 0.5);
  cx.moveTo(g0[0], g0[1]);
  cx.quadraticCurveTo(gc[0], gc[1], g1[0], g1[1]);
  cx.stroke();
  const nu = W2(-1, 0);
  cx.fillStyle = inkColor(0.55);
  cx.beginPath();
  cx.ellipse(nu[0], nu[1], 4, 2.4, c.a, 0, 6.283);
  cx.fill();
  const pv = 0.7 + 1.6 * Math.abs(Math.sin((c.cv * Math.PI) / 3.5));
  for (const sy of [-1, 1]) {
    const p = W2(-10.5, sy * 3.4);
    cx.strokeStyle = inkColor(0.5);
    cx.beginPath();
    cx.arc(p[0], p[1], pv, 0, 6.283);
    cx.stroke();
  }
  for (const v of c.vac) {
    const r = Math.max(0.6, 2.4 * (1 - v.age / 15));
    const p = W2(Math.cos(v.ang) * 5.5, Math.sin(v.ang) * 3.2);
    cx.fillStyle = inkColor(0.5);
    cx.beginPath();
    cx.arc(p[0], p[1], r, 0, 6.283);
    cx.fill();
    cx.strokeStyle = inkColor(0.4);
    cx.stroke();
  }
}

function drawAmo(cx: CanvasRenderingContext2D, a: Amoeba, tt: number): void {
  const N = 18;
  const pse = a.eng > 0 ? 0.2 : 0.8;
  cx.beginPath();
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 6.283;
    const r =
      12 *
        (1 +
          0.3 * Math.sin(3 * t + tt * 1.3 + a.ph) +
          0.2 * Math.sin(5 * t - tt * 0.9) +
          pse * 0.5 * Math.pow(Math.max(0, Math.cos(t - a.a)), 2)) +
      (a.eng > 0 ? 4 * Math.sin((Math.min(3, a.eng) / 3) * 3.1416) : 0);
    const x = a.x + Math.cos(t) * r;
    const y = a.y + Math.sin(t) * r;
    if (i) cx.lineTo(x, y);
    else cx.moveTo(x, y);
  }
  cx.fillStyle = 'rgba(198,142,48,.24)';
  cx.strokeStyle = 'rgba(122,82,26,.62)';
  cx.lineWidth = 1;
  cx.fill();
  cx.stroke();
  cx.fillStyle = inkColor(0.3);
  for (let i = 0; i < 12; i++) {
    const t = tt * 0.5 * (i % 2 ? 1 : -1) + i * 0.52;
    const r = 3 + (i % 4) * 1.8;
    cx.beginPath();
    cx.arc(a.x + Math.cos(t) * r, a.y + Math.sin(t * 1.2) * r * 0.8, 0.7, 0, 6.283);
    cx.fill();
  }
  cx.fillStyle = inkColor(0.55);
  cx.beginPath();
  cx.arc(a.x + Math.cos(tt * 0.3) * 2, a.y + Math.sin(tt * 0.4) * 2, 2.2, 0, 6.283);
  cx.fill();
  for (const v of a.vac) {
    cx.fillStyle = inkColor(0.5);
    cx.beginPath();
    cx.arc(a.x + Math.cos(v.ang) * 5, a.y + Math.sin(v.ang) * 5, Math.max(0.6, 2 * (1 - v.age / 15)), 0, 6.283);
    cx.fill();
  }
}

export interface FaunaStepOptions {
  spores: number[];
  hasColony: boolean;
  onKillSpore?: (id: number) => void;
  onNarrate?: (line: string) => void;
}

export function stepAndDrawFauna(
  fs: FaunaState,
  cx: CanvasRenderingContext2D,
  dt: number,
  tt: number,
  bounds: PaperBounds,
  cenx: number,
  ceny: number,
  opts: FaunaStepOptions,
): void {
  if (!fs.bac.length && bounds.w > 0 && bounds.h > 0) seedFauna(fs, bounds);

  const say = (key: string, lines: string[]) => {
    if (!opts.onNarrate) return;
    if (tt - fs.lastNarr < 8 || tt - (fs.narrKeys[key] ?? -99) < 35) return;
    fs.lastNarr = tt;
    fs.narrKeys[key] = tt;
    opts.onNarrate(lines[(Math.random() * lines.length) | 0]);
  };

  const minX = bounds.x + PAPER_PAD;
  const maxX = Math.max(minX, bounds.x + bounds.w - PAPER_PAD);
  const minY = bounds.y + PAPER_PAD;
  const maxY = Math.max(minY, bounds.y + bounds.h - PAPER_PAD);

  const bounce = (o: { x: number; y: number; a: number }) => {
    if (o.x < minX || o.x > maxX) {
      o.a = Math.PI - o.a;
      o.x = Math.max(minX, Math.min(maxX, o.x));
    }
    if (o.y < minY || o.y > maxY) {
      o.a = -o.a;
      o.y = Math.max(minY, Math.min(maxY, o.y));
    }
  };

  // Bacilli: run-and-tumble chemotaxis, binary fission, viral infection
  for (const b of fs.bac) {
    b.run -= dt;
    if (b.run <= 0) {
      const to = Math.atan2(ceny - b.y, cenx - b.x);
      const toward = Math.cos(b.a - to) > 0;
      if (!toward || Math.random() < 0.35) {
        b.a =
          opts.hasColony && Math.random() < 0.55
            ? to + (Math.random() - 0.5) * 1.4
            : Math.random() * 6.283;
      }
      b.run = toward ? 1.2 + Math.random() : 0.3 + Math.random() * 0.5;
    }
    if (b.inf < 0 && b.div === 0) b.age += dt;
    const sp = b.inf >= 0 ? b.v * 0.3 : b.v;
    b.x += Math.cos(b.a) * sp * dt;
    b.y += Math.sin(b.a) * sp * dt;
    bounce(b);

    if (b.inf < 0 && b.age > 16 && fs.bac.length < 95 && !b.div) b.div = 0.001;
    if (b.div > 0) {
      b.div += dt / 1.6;
      if (b.div >= 1) {
        b.div = 0;
        b.age = 0;
        const c = newBac(b.x + Math.cos(b.a + 1.57) * 3, b.y + Math.sin(b.a + 1.57) * 3);
        c.a = b.a + 0.8;
        fs.bac.push(c);
        say('fission', [
          'A single cell becomes two. Left alone, a bacterium can divide every twenty minutes.',
          'Fission: the chromosome is copied, the wall pinches shut, and one life is now two.',
        ]);
      }
    }

    if (b.inf >= 0) {
      b.inf += dt;
      if (b.inf > 6) {
        b.dead = true;
        for (let k = 0; k < 3 && fs.phg.length < 14; k++) {
          fs.phg.push({ x: b.x, y: b.y, a: Math.random() * 6.283, v: 20, t: 0 });
        }
        for (let k = 0; k < 10; k++) {
          fs.burst.push({
            x: b.x,
            y: b.y,
            vx: (Math.random() - 0.5) * 60,
            vy: (Math.random() - 0.5) * 60,
            t: 0,
          });
        }
        say('lysis', [
          'Lysis. The virus has turned the cell into a factory, and the factory has burst.',
          'Within the host, a hundred new viruses were assembled. Now they are free to find the next.',
        ]);
      }
    }
  }

  // Conjugation pili
  fs.pairT -= dt;
  if (fs.pairT <= 0 && fs.bac.length > 2) {
    fs.pairT = 0.7;
    const a = fs.bac[(Math.random() * fs.bac.length) | 0];
    const b = fs.bac[(Math.random() * fs.bac.length) | 0];
    if (
      a !== b &&
      a.inf < 0 &&
      b.inf < 0 &&
      Math.hypot(a.x - b.x, a.y - b.y) < 20 &&
      !fs.pili.some((p) => p.a === a || p.b === a || p.a === b || p.b === b) &&
      fs.pili.length < 4
    ) {
      fs.pili.push({ a, b, t: 0 });
      say('conj', [
        'Two cells touch. A thin bridge, the pilus, opens, and a ring of genes crosses over.',
        'Bacteria have no sex, yet they trade genes. One may gain, in a minute, what took another a thousand years.',
      ]);
    }
  }
  cx.lineWidth = 0.8;
  for (let i = fs.pili.length - 1; i >= 0; i--) {
    const p = fs.pili[i];
    p.t += dt;
    if (p.t > 3.2 || p.a.dead || p.b.dead) {
      if (p.t > 3.2 && !p.b.dead) p.b.plas = 1;
      fs.pili.splice(i, 1);
      continue;
    }
    const k = Math.min(1, p.t / 1);
    cx.strokeStyle = inkColor(0.5);
    cx.beginPath();
    cx.moveTo(p.a.x, p.a.y);
    cx.lineTo(p.a.x + (p.b.x - p.a.x) * k, p.a.y + (p.b.y - p.a.y) * k);
    cx.stroke();
    if (p.t > 1) {
      const q = Math.min(1, (p.t - 1) / 2);
      cx.strokeStyle = 'rgba(120,60,150,.85)';
      cx.beginPath();
      cx.arc(p.a.x + (p.b.x - p.a.x) * q, p.a.y + (p.b.y - p.a.y) * q, 1, 0, 6.283);
      cx.stroke();
    }
  }

  // Phage waves enter strictly from the paper edges
  if (tt > fs.nextWave && fs.bac.length) {
    fs.nextWave = tt + 30 + Math.random() * 12;
    for (let k = 0; k < 5 && fs.phg.length < 14; k++) {
      const side = (Math.random() * 4) | 0;
      const x = side === 0 ? minX : side === 1 ? maxX : minX + Math.random() * (maxX - minX);
      const y = side === 2 ? minY : side === 3 ? maxY : minY + Math.random() * (maxY - minY);
      fs.phg.push({
        x,
        y,
        a: Math.atan2(ceny - y, cenx - x) + (Math.random() - 0.5) * 1.5,
        v: 22,
        t: 0,
      });
    }
    say('phage', [
      'A wave of bacteriophage drifts in. They are not quite alive: they can only reproduce by borrowing another cell.',
      'Bacteriophage. The most abundant biological entity on Earth, and tonight, hunting.',
    ]);
  }
  for (let i = fs.phg.length - 1; i >= 0; i--) {
    const p = fs.phg[i];
    p.t += dt;
    p.a += (Math.random() - 0.5) * 2 * dt;
    let tg: Bacillus | null = null;
    let bd = 140;
    for (const b of fs.bac) {
      if (b.inf < 0 && !b.dead) {
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        if (d < bd) {
          bd = d;
          tg = b;
        }
      }
    }
    if (tg) {
      const to = Math.atan2(tg.y - p.y, tg.x - p.x);
      p.a += Math.atan2(Math.sin(to - p.a), Math.cos(to - p.a)) * Math.min(1, dt * 3);
      if (bd < 6) {
        tg.inf = 0;
        tg.ph = p.a;
        fs.phg.splice(i, 1);
        continue;
      }
    }
    p.x += Math.cos(p.a) * p.v * dt;
    p.y += Math.sin(p.a) * p.v * dt;
    bounce(p);
    drawPhage(cx, p.x, p.y, p.a, false);
    if (p.t > 40) fs.phg.splice(i, 1);
  }
  for (const b of fs.bac) {
    if (b.inf >= 0) {
      drawPhage(cx, b.x + Math.cos(b.ph + 1.5) * 4, b.y + Math.sin(b.ph + 1.5) * 4, b.ph + 1.5 + 3.14, true);
    }
  }
  for (let i = fs.burst.length - 1; i >= 0; i--) {
    const p = fs.burst[i];
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampPointToPaper(p, bounds, 4);
    p.vx *= 0.96;
    p.vy *= 0.96;
    if (p.t > 1.2) {
      fs.burst.splice(i, 1);
      continue;
    }
    cx.fillStyle = `rgba(190,140,60,${(0.5 * (1 - p.t / 1.2)).toFixed(2)})`;
    cx.beginPath();
    cx.arc(p.x, p.y, 1 + p.t, 0, 6.283);
    cx.fill();
  }

  // Ciliates hunt bacilli
  for (const c of fs.cil) {
    c.cv += dt;
    c.ph += dt;
    c.full = Math.max(0, (c.full ?? 0) - dt);
    let tg: Bacillus | null = null;
    let bd = 110;
    if (c.full <= 0) {
      for (const b of fs.bac) {
        if (!b.dead) {
          const d = Math.hypot(b.x - c.x, b.y - c.y);
          if (d < bd) {
            bd = d;
            tg = b;
          }
        }
      }
    }
    if (tg) {
      const to = Math.atan2(tg.y - c.y, tg.x - c.x);
      c.a += Math.atan2(Math.sin(to - c.a), Math.cos(to - c.a)) * Math.min(1, dt * 4);
      if (bd < 9) {
        tg.dead = true;
        c.full = 9;
        c.vac.push({ age: 0, ang: Math.random() * 6.283 });
        say('eat', [
          'A ciliate has caught a bacillus. It is swept toward the mouth and wrapped in a vacuole, a tiny stomach.',
          'The hunter does not chew. It swallows whole, and digestion begins in the dark of the vacuole.',
        ]);
      }
    } else {
      c.run -= dt;
      if (c.run <= 0) {
        c.a += (Math.random() - 0.5) * 1.6;
        c.run = 0.6 + Math.random();
      }
    }
    c.x += Math.cos(c.a) * c.v * dt;
    c.y += Math.sin(c.a) * c.v * dt;
    bounce(c);
    for (let i = c.vac.length - 1; i >= 0; i--) {
      const v = c.vac[i];
      v.age += dt;
      v.ang += dt * 0.9;
      if (v.age > 15) c.vac.splice(i, 1);
    }
    drawCil(cx, c, tt);
  }

  // Amoebae engulf dormant spores
  for (const a of fs.amo) {
    let tg: number | null = null;
    let bd = 170;
    for (let i = 0; i < opts.spores.length; i += 3) {
      const d = Math.hypot(opts.spores[i] - a.x, opts.spores[i + 1] - a.y);
      if (d < bd) {
        bd = d;
        tg = i;
      }
    }
    if (a.eng > 0) {
      a.eng += dt;
      if (a.eng > 3) {
        a.eng = 0;
        a.vac.push({ age: 0, ang: Math.random() * 6.283 });
        if (a.tid != null) {
          opts.onKillSpore?.(a.tid);
          a.tid = null;
        }
      }
    } else if (tg != null) {
      const to = Math.atan2(opts.spores[tg + 1] - a.y, opts.spores[tg] - a.x);
      a.a += Math.atan2(Math.sin(to - a.a), Math.cos(to - a.a)) * Math.min(1, dt * 2);
      a.x += Math.cos(a.a) * 11 * dt;
      a.y += Math.sin(a.a) * 11 * dt;
      bounce(a);
      if (bd < 12) {
        a.eng = 0.01;
        a.tid = opts.spores[tg + 2];
        say('amo', [
          'An amoeba does not hunt so much as flow. It pours itself around a dormant spore and takes it in.',
          'No mouth, no limbs. The amoeba simply becomes a larger version of itself, with the prey inside.',
        ]);
      }
    } else {
      a.a += (Math.random() - 0.5) * dt * 1.5;
      a.x += Math.cos(a.a) * 6 * dt;
      a.y += Math.sin(a.a) * 6 * dt;
      bounce(a);
    }
    for (let i = a.vac.length - 1; i >= 0; i--) {
      const v = a.vac[i];
      v.age += dt;
      v.ang += dt * 0.5;
      if (v.age > 15) a.vac.splice(i, 1);
    }
    drawAmo(cx, a, tt);
  }

  for (let i = fs.bac.length - 1; i >= 0; i--) {
    if (fs.bac[i].dead) fs.bac.splice(i, 1);
  }
  fs.nextImm -= dt;
  if (fs.bac.length < 45 && fs.nextImm <= 0) {
    fs.nextImm = 0.6;
    const x = Math.random() < 0.5 ? minX : maxX;
    fs.bac.push(newBac(x, minY + Math.random() * (maxY - minY)));
  }
  for (const b of fs.bac) drawBac(cx, b, tt);

  if (Math.random() < 0.004) {
    say('quorum', [
      'The colony is counting itself. When enough cells gather, they sense it, and they glow together.',
      'Quorum sensing: no leader, no signal but chemistry, and yet the whole colony pulses as one.',
    ]);
  }
}
