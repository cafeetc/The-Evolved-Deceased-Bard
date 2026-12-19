import { MAX_CHILDREN, MEDS, RYB_STOPS } from './constants';
import type { FaceMode, MediumId, ParticleInfo, VariantId } from './types';

export function rybToHsl(hue: number): number {
  const clamped = ((hue % 360) + 360) % 360;
  for (let i = 1; i < RYB_STOPS.length; i++) {
    if (clamped <= RYB_STOPS[i][0]) {
      const a = RYB_STOPS[i - 1];
      const b = RYB_STOPS[i];
      return a[1] + ((b[1] - a[1]) * (clamped - a[0])) / (b[0] - a[0]);
    }
  }
  return 0;
}

export function hueDelta(a: number, b: number): number {
  return ((b - a + 540) % 360) - 180;
}

export function mixMed(a: MediumId, b: MediumId): MediumId {
  if (a === b) return a;
  const key = [a, b].sort().join('+');
  const table: Record<string, MediumId> = {
    'gouache+watercolor': 'gouache',
    'ink+watercolor': 'watercolor',
    'gouache+oil': 'oil',
    'gouache+ink': 'gouache',
  };
  return table[key] ?? 'watercolor';
}

export function paletteForPart(
  vid: VariantId,
  part: string,
  fp: boolean,
  faceMode: FaceMode,
  rng: () => number,
): { hue: number; sat: number; med: MediumId } {
  if (fp) {
    return {
      hue: faceMode === 'green' ? 180 : 300,
      sat: 0.9,
      med: 'gouache',
    };
  }
  if (part === 'head') {
    return { hue: 0, sat: 0, med: 'graphite' };
  }
  const side = /back|leg-b/.test(part) ? 0 : /front|leg-a/.test(part) ? 1 : 2;
  switch (vid) {
    case 'skeleton':
      return {
        hue: 240 + rng() * 60,
        sat: 0.55 + rng() * 0.35,
        med: rng() < 0.6 ? 'ink' : 'watercolor',
      };
    case 'cardboard':
      return {
        hue: side === 0 ? 60 : side === 1 ? 240 : rng() < 0.5 ? 60 : 240,
        sat: 0.8,
        med: 'gouache',
      };
    case 'jelly':
      return {
        hue: /foot/.test(part)
          ? 0
          : /torso|pelvis|neck/.test(part)
            ? 120
            : /upper$|lower$/.test(part)
              ? 240
              : rng() < 0.5
                ? 0
                : 120,
        sat: 0.85,
        med: rng() < 0.7 ? 'watercolor' : 'oil',
      };
    case 'swarm': {
      const hs = [0, 150, 210];
      return {
        hue: hs[(rng() * 3) | 0],
        sat: 0.8,
        med: rng() < 0.75 ? 'watercolor' : 'alcohol',
      };
    }
    default:
      return {
        hue: 270,
        sat: 0.5 + rng() * 0.3,
        med: rng() < 0.7 ? 'ink' : 'alcohol',
      };
  }
}

export interface ArtPhysicsState {
  info: Map<number, ParticleInfo>;
  children: number[];
  births: number;
  muds: number;
  repels: number;
  grid: Map<number, number[]>;
  pushBuf: Float32Array;
}

export function createArtPhysicsState(maxParticles: number): ArtPhysicsState {
  return {
    info: new Map<number, ParticleInfo>(),
    children: [],
    births: 0,
    muds: 0,
    repels: 0,
    grid: new Map<number, number[]>(),
    pushBuf: new Float32Array(maxParticles * 2),
  };
}

export interface ArtPhysicsCallbacks {
  spawn?: (x: number, y: number, k: number, e: number, a: number, b: number) => number;
  kill?: (id: number) => void;
  onBirth?: (childId: number, parentAId: number, parentBId: number, part: string) => void;
  rng?: () => number;
}

export function stepArtPhysics(
  state: ArtPhysicsState,
  buf: Float32Array,
  n: number,
  dt: number,
  tt: number,
  enabled: boolean,
  cb: ArtPhysicsCallbacks = {},
): number {
  if (!enabled || n < 2) return 0;
  const rng = cb.rng ?? Math.random;
  const pushB = state.pushBuf;
  const len = Math.min(n * 2, pushB.length);
  pushB.fill(0, 0, len);

  const grid = state.grid;
  grid.clear();
  const R = 24;

  for (let i = 0; i < n; i++) {
    const o = i * 8;
    const key = ((buf[o] / R) | 0) * 1000 + ((buf[o + 1] / R) | 0);
    let list = grid.get(key);
    if (!list) {
      list = [];
      grid.set(key, list);
    }
    list.push(i);
  }

  let pairsChecked = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 8;
    const idA = buf[o + 7] | 0;
    const A = state.info.get(idA);
    if (!A || A.hue == null) continue;
    const x = buf[o];
    const y = buf[o + 1];
    const gx = (x / R) | 0;
    const gy = (y / R) | 0;

    for (let ax = -1; ax <= 1; ax++) {
      for (let ay = -1; ay <= 1; ay++) {
        const list = grid.get((gx + ax) * 1000 + (gy + ay));
        if (!list) continue;
        for (const j of list) {
          if (j <= i) continue;
          const q = j * 8;
          const idB = buf[q + 7] | 0;
          const B = state.info.get(idB);
          if (!B || B.hue == null) continue;
          const dx = buf[q] - x;
          const dy = buf[q + 1] - y;
          const d = Math.hypot(dx, dy);
          if (d > R || d < 0.5) continue;

          pairsChecked++;
          interactPair(state, A, B, i, j, buf, dx / d, dy / d, d, dt, tt, cb, rng);
        }
      }
    }
  }

  while (state.children.length > MAX_CHILDREN) {
    const id = state.children.shift();
    if (id != null) {
      state.info.delete(id);
      cb.kill?.(id);
    }
  }
  return pairsChecked;
}

function interactPair(
  state: ArtPhysicsState,
  A: ParticleInfo,
  B: ParticleInfo,
  i: number,
  j: number,
  buf: Float32Array,
  ux: number,
  uy: number,
  d: number,
  dt: number,
  tt: number,
  cb: ArtPhysicsCallbacks,
  rng: () => number,
): void {
  if (A.med === 'graphite' || B.med === 'graphite' || A.sat < 0.12 || B.sat < 0.12) return;
  const MA = A.med;
  const MB = B.med;
  const dd = Math.abs(hueDelta(A.hue, B.hue));
  const oil =
    (MA === 'oil' && MB !== 'oil' && MB !== 'gouache') ||
    (MB === 'oil' && MA !== 'oil' && MA !== 'gouache');
  const bloom = MA === 'alcohol' || MB === 'alcohol';

  let f = 0;
  let sw = 0;
  if (oil) {
    f = -1.2;
    if (rng() < 0.002) state.repels++;
  } else if (bloom) {
    f = -1;
    if (MA === 'alcohol') B.sat = Math.max(0.1, B.sat - 0.05 * dt);
    if (MB === 'alcohol') A.sat = Math.max(0.1, A.sat - 0.05 * dt);
  } else if (dd < 35) {
    f = 0.5;
    const ra = 0.6 * MEDS[MA].bleed * dt;
    const rb = 0.6 * MEDS[MB].bleed * dt;
    const ha = hueDelta(A.hue, B.hue);
    const hb = -ha;
    A.hue = (A.hue + ha * Math.min(0.5, ra) + 360) % 360;
    B.hue = (B.hue + hb * Math.min(0.5, rb) + 360) % 360;
  } else if (dd > 145) {
    f = -0.9;
    if (d < 9) {
      A.sat = Math.max(0.05, A.sat - 0.5 * dt);
      B.sat = Math.max(0.05, B.sat - 0.5 * dt);
      A.mix += dt;
      B.mix += dt;
    }
  } else {
    f = 0.15;
    sw = 0.6;
    if (d < 10) {
      A.mix += dt;
      B.mix += dt;
    }
  }

  const pushB = state.pushBuf;
  const falloff = 1 - d / 24;
  const fi = f * 0.05 * falloff;
  const ti = sw * 0.05 * falloff;
  pushB[i * 2] += fi * ux - ti * uy;
  pushB[i * 2 + 1] += fi * uy + ti * ux;
  pushB[j * 2] -= fi * ux - ti * uy;
  pushB[j * 2 + 1] -= fi * uy + ti * ux;

  if (
    A.mix > 1.2 &&
    B.mix > 1.2 &&
    tt - A.cool > 3 &&
    tt - B.cool > 3 &&
    state.children.length < MAX_CHILDREN &&
    !oil &&
    !bloom &&
    cb.spawn
  ) {
    const o = i * 8;
    const q = j * 8;
    const x = (buf[o] + buf[q]) / 2;
    const y = (buf[o + 1] + buf[q + 1]) / 2;
    const mud = dd > 145;
    const hue = mud ? 0 : (A.hue + hueDelta(A.hue, B.hue) / 2 + 360) % 360;
    const sat = mud ? 0.1 : Math.min(1, ((A.sat + B.sat) / 2) * 1.15);
    const med: MediumId = mud ? 'graphite' : mixMed(MA, MB);
    const parentAId = buf[o + 7] | 0;
    const parentBId = buf[q + 7] | 0;
    const id = cb.spawn(x, y, buf[o + 2] | 0, 1, parentAId, parentBId);
    if (id >= 0) {
      state.info.set(id, {
        hue,
        sat,
        med,
        t: 0.5,
        edge: false,
        fp: false,
        part: 'child',
        mix: 0,
        cool: tt,
        child: true,
      });
      state.children.push(id);
      state.births++;
      if (mud) state.muds++;
      cb.onBirth?.(id, parentAId, parentBId, A.part);
      A.hue = (A.hue + hueDelta(A.hue, hue) * 0.15 + 360) % 360;
      B.hue = (B.hue + hueDelta(B.hue, hue) * 0.15 + 360) % 360;
    }
    A.mix = B.mix = 0;
    A.cool = B.cool = tt;
  }
}

export function resolveParticleFill(
  inf: ParticleInfo | undefined,
  hs: number,
  deg: number,
  faceMode: FaceMode,
  artOn: boolean,
): { color: string; alphaMul: number } {
  if (!inf) {
    return {
      color: `hsl(${hs % 360},12%,${deg > 0 ? 18 : 30}%)`,
      alphaMul: 1,
    };
  }
  if (inf.fp && faceMode !== 'orig') {
    return {
      color: faceMode === 'purple' ? 'hsl(282,55%,42%)' : 'hsl(140,50%,36%)',
      alphaMul: 1,
    };
  }
  if (inf.hue != null && artOn && !(inf.edge && inf.med === 'graphite')) {
    const M = MEDS[inf.med] ?? MEDS.ink;
    const hh = Math.round(rybToHsl(((inf.hue % 360) + 360) % 360));
    let sa = inf.sat * M.s;
    let l = inf.med === 'graphite' ? 20 + inf.t * 52 : M.l;
    if (inf.edge) {
      sa *= 0.65;
      l = Math.min(l, 30);
    }
    return {
      color: `hsl(${hh},${Math.round(sa)}%,${Math.round(l)}%)`,
      alphaMul: M.a,
    };
  }
  if (inf.edge) {
    return {
      color: `hsl(${hs % 360},10%,16%)`,
      alphaMul: 1,
    };
  }
  return {
    color: `hsl(${hs % 360},8%,${Math.round(20 + inf.t * 52)}%)`,
    alphaMul: 1,
  };
}
