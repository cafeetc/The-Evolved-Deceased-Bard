import {
  BASE_JOINTS,
  BONE_OF,
  JOINT_PARENT,
  createSeededRng,
  kindOfPart,
  toWorld,
} from './constants';
import { paletteForPart } from './artPhysics';
import { ATLAS_SRC, getTileRect } from './atlas';
import { buildAtlasPartBoxes } from './atlasModels';
import type {
  FaceMode,
  FigureData,
  GlyphmanVariant,
  JointMap,
  JointName,
  LocalPoseItem,
  ModelId,
  ParticleInfo,
  Point2D,
  WalkKeys,
} from './types';

export interface SamplePoint {
  x: number;
  y: number;
  t: number;
}

export interface RasterizedPiece {
  part: string;
  inner: SamplePoint[];
  edge: SamplePoint[];
  area: number;
  sourceTileIdx?: number;
}

export function cloneJoints(src: JointMap = BASE_JOINTS): JointMap {
  const out = {} as JointMap;
  for (const k of Object.keys(src) as JointName[]) {
    out[k] = [src[k][0], src[k][1]];
  }
  return out;
}

export function frameOf(
  joints: JointMap,
  bone: [JointName, JointName],
): { A: Point2D; ex: Point2D } {
  const A = joints[bone[0]];
  const B = joints[bone[1]];
  let dx = B[0] - A[0];
  let dy = B[1] - A[1];
  let L = Math.hypot(dx, dy);
  if (L < 1e-3) {
    const n = joints.neck;
    const hd = joints.head;
    dx = hd[0] - n[0];
    dy = hd[1] - n[1];
    L = Math.hypot(dx, dy) || 1;
  }
  return { A, ex: [dx / L, dy / L] };
}

export function jointDescendants(name: JointName): JointName[] {
  const keys = Object.keys(JOINT_PARENT) as JointName[];
  return keys.filter((k) => {
    let p: JointName | undefined = JOINT_PARENT[k];
    while (p) {
      if (p === name) return true;
      p = JOINT_PARENT[p];
    }
    return false;
  });
}

export function dragJoint(joints: JointMap, name: JointName, tx: number, ty: number): void {
  if (name === 'hip') {
    const dx = tx - joints.hip[0];
    const dy = ty - joints.hip[1];
    for (const k of Object.keys(joints) as JointName[]) {
      joints[k][0] += dx;
      joints[k][1] += dy;
    }
    return;
  }
  const parent = JOINT_PARENT[name];
  if (!parent) return;
  const P0 = joints[parent];
  const a0 = Math.atan2(joints[name][1] - P0[1], joints[name][0] - P0[0]);
  const a1 = Math.atan2(ty - P0[1], tx - P0[0]);
  const da = a1 - a0;
  const c = Math.cos(da);
  const s = Math.sin(da);
  for (const k of [name, ...jointDescendants(name)]) {
    const x = joints[k][0] - P0[0];
    const y = joints[k][1] - P0[1];
    joints[k][0] = P0[0] + x * c - y * s;
    joints[k][1] = P0[1] + x * s + y * c;
  }
}

export function rotateSubtree(
  joints: JointMap,
  name: JointName,
  about: JointName,
  ang: number,
): void {
  const o = joints[about];
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  for (const k of [name, ...jointDescendants(name)]) {
    const x = joints[k][0] - o[0];
    const y = joints[k][1] - o[1];
    joints[k][0] = o[0] + x * c - y * s;
    joints[k][1] = o[1] + x * s + y * c;
  }
}

export function writePosePositions(
  joints: JointMap,
  localPose: LocalPoseItem[],
  out: Float32Array,
): void {
  const cache: Record<string, { A: Point2D; ex: Point2D }> = {};
  for (let i = 0; i < localPose.length; i++) {
    const l = localPose[i];
    const ky = `${l.pair[0]}|${l.pair[1]}`;
    const f = cache[ky] ?? (cache[ky] = frameOf(joints, l.pair));
    const rx = f.A[0] + f.ex[0] * l.u - f.ex[1] * l.v;
    const ry = f.A[1] + f.ex[1] * l.u + f.ex[0] * l.v;
    const w = toWorld([rx, ry]);
    out[i * 2] = w[0];
    out[i * 2 + 1] = w[1];
  }
}

export interface WalkState {
  amp: number;
  phase: number;
  base: JointMap | null;
  offset: Point2D;
}

export function createWalkState(): WalkState {
  return {
    amp: 0,
    phase: 0,
    base: null,
    offset: [0, 0],
  };
}

export function resetWalkState(ws: WalkState): void {
  ws.amp = 0;
  ws.phase = 0;
  ws.base = null;
  ws.offset = [0, 0];
}

export function stepWalkPose(
  ws: WalkState,
  currentJoints: JointMap,
  keys: WalkKeys,
  dt: number,
): { joints: JointMap; settled: boolean } | null {
  const mx = keys.d - keys.a;
  const my = keys.s - keys.w;
  const mv = Math.hypot(mx, my);
  const moving = mv > 0;
  if (!moving && !ws.base) return null;

  if (moving && !ws.base) {
    ws.base = cloneJoints(currentJoints);
    ws.offset = [0, 0];
    ws.phase = 0;
  }

  ws.amp += ((moving ? 1 : 0) - ws.amp) * Math.min(1, dt * 8);
  const A = ws.amp;
  ws.phase += dt * (moving ? 7.2 : 7.2 * A);

  if (moving) {
    const sp = 130 * dt * A;
    ws.offset[0] += (mx / mv) * sp;
    ws.offset[1] += (my / mv) * sp * 0.8;
  }

  const J2 = cloneJoints(ws.base!);
  const s = Math.sin(ws.phase);
  const nx = mx / (mv || 1);
  const lean = nx * 0.07 * A + s * 0.03 * A;

  rotateSubtree(J2, 'neck', 'hip', lean);
  rotateSubtree(J2, 'head', 'neck', -lean * 0.8);
  rotateSubtree(J2, 'elR', 'shR', 0.5 * A * Math.sin(ws.phase + Math.PI));
  rotateSubtree(J2, 'wrR', 'elR', 0.25 * A * Math.sin(ws.phase + Math.PI + 0.6));
  rotateSubtree(J2, 'elL', 'shL', 0.5 * A * s);
  rotateSubtree(J2, 'wrL', 'elL', 0.25 * A * Math.sin(ws.phase + 0.6));

  const liftR = Math.max(0, Math.sin(ws.phase));
  const liftL = Math.max(0, Math.sin(ws.phase + Math.PI));
  rotateSubtree(J2, 'knR', 'hipR', 0.34 * A * Math.sin(ws.phase));
  rotateSubtree(J2, 'anR', 'knR', -0.6 * A * liftR);
  rotateSubtree(J2, 'knL', 'hipL', 0.34 * A * Math.sin(ws.phase + Math.PI));
  rotateSubtree(J2, 'anL', 'knL', 0.6 * A * liftL);

  const bob = -9 * Math.abs(s) * A;
  let tx = ws.offset[0];
  let ty = ws.offset[1] + bob;
  const hw = toWorld([J2.hip[0] + tx, J2.hip[1] + ty]);
  const cx2 = Math.max(50, Math.min(590, hw[0]));
  const cy2 = Math.max(190, Math.min(560, hw[1]));
  if (cx2 !== hw[0]) {
    tx += (cx2 - hw[0]) / 0.85;
    ws.offset[0] += (cx2 - hw[0]) / 0.85;
  }
  if (cy2 !== hw[1]) {
    ty += (cy2 - hw[1]) / 0.85;
    ws.offset[1] += (cy2 - hw[1]) / 0.85;
  }
  for (const k of Object.keys(J2) as JointName[]) {
    J2[k][0] += tx;
    J2[k][1] += ty;
  }

  let settled = false;
  if (!moving && A < 0.03) {
    ws.base = null;
    ws.amp = 0;
    settled = true;
  }
  return { joints: J2, settled };
}

const atlasAssetCache = new Map<ModelId, Promise<RasterizedPiece[]>>();
let atlasImagePromise: Promise<HTMLImageElement> | null = null;

function loadAtlasImage(atlasSrc = ATLAS_SRC): Promise<HTMLImageElement> {
  if (atlasImagePromise) return atlasImagePromise;
  atlasImagePromise = new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => resolve(im);
    im.onerror = () => {
      atlasImagePromise = null;
      reject(new Error(`Failed to load atlas image: ${atlasSrc}`));
    };
    im.src = atlasSrc;
  });
  return atlasImagePromise;
}

/**
 * Rasterizes all anatomical pieces of an Atlas-Native model directly from the
 * 844-mask sprite atlas (image_7dc53d34.png), transforming each tile's white-on-black
 * silhouette into the exact rig-space bone box on the 19-joint skeleton.
 */
export async function loadAtlasModelAssets(
  model: ModelId,
  atlasSrc = ATLAS_SRC,
): Promise<RasterizedPiece[]> {
  const cached = atlasAssetCache.get(model);
  if (cached) return cached;

  const promise = loadAtlasImage(atlasSrc).then((atlasImg) => {
    const boxes = buildAtlasPartBoxes(model, BASE_JOINTS);
    const pieces: RasterizedPiece[] = [];
    const tileSize = 48;
    const canvas = document.createElement('canvas');
    canvas.width = tileSize;
    canvas.height = tileSize;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return pieces;

    for (const box of boxes) {
      const { sx, sy, sw, sh } = getTileRect(box.tileIdx);
      ctx.clearRect(0, 0, tileSize, tileSize);
      ctx.drawImage(atlasImg, sx, sy, sw, sh, 0, 0, tileSize, tileSize);
      const data = ctx.getImageData(0, 0, tileSize, tileSize).data;

      // Measure tight bounding box of visible silhouette inside the 48×48 tile
      const isLit = (i: number, j: number) => {
        if (i < 0 || j < 0 || i >= tileSize || j >= tileSize) return false;
        const o = (j * tileSize + i) * 4;
        const lum = (data[o] * 77 + data[o + 1] * 150 + data[o + 2] * 29) >> 8;
        return lum > 36;
      };

      let minX = tileSize;
      let maxX = -1;
      let minY = tileSize;
      let maxY = -1;
      for (let j = 0; j < tileSize; j++) {
        for (let i = 0; i < tileSize; i++) {
          if (isLit(i, j)) {
            if (i < minX) minX = i;
            if (i > maxX) maxX = i;
            if (j < minY) minY = j;
            if (j > maxY) maxY = j;
          }
        }
      }
      if (maxX < minX || maxY < minY) {
        minX = 4;
        maxX = tileSize - 5;
        minY = 4;
        maxY = tileSize - 5;
      }

      const spanX = Math.max(1, maxX - minX + 1);
      const spanY = Math.max(1, maxY - minY + 1);
      const cosA = Math.cos(box.angle);
      const sinA = Math.sin(box.angle);
      const inner: SamplePoint[] = [];
      const edge: SamplePoint[] = [];

      for (let j = minY; j <= maxY; j++) {
        for (let i = minX; i <= maxX; i++) {
          if (!isLit(i, j)) continue;
          const o = (j * tileSize + i) * 4;
          const lum = (data[o] * 77 + data[o + 1] * 150 + data[o + 2] * 29) >> 8;
          // Map normalized tile coordinates [-0.5, 0.5] into the bone-aligned box
          const lx = ((i - minX + 0.5) / spanX - 0.5) * box.w;
          const ly = ((j - minY + 0.5) / spanY - 0.5) * box.h;
          const pt: SamplePoint = {
            x: box.cx + lx * cosA - ly * sinA,
            y: box.cy + lx * sinA + ly * cosA,
            t: Math.min(1, lum / 255),
          };
          if (!isLit(i - 1, j) || !isLit(i + 1, j) || !isLit(i, j - 1) || !isLit(i, j + 1)) {
            edge.push(pt);
          } else {
            inner.push(pt);
          }
        }
      }

      pieces.push({
        part: box.part,
        inner,
        edge,
        area: box.area,
        sourceTileIdx: box.tileIdx,
      });
    }

    return pieces;
  });

  atlasAssetCache.set(model, promise);
  return promise;
}

export function sampleFigureFromPieces(
  variant: GlyphmanVariant,
  pcs: RasterizedPiece[],
  faceMode: FaceMode,
  rng: () => number = createSeededRng(12345),
): FigureData {
  const tot = pcs.reduce((s, p) => s + Math.pow(p.area, 0.85), 0) || 1;
  const P: Array<[number, number, number, number]> = [];
  const LP: LocalPoseItem[] = [];
  const INF: ParticleInfo[] = [];

  for (const pc of pcs) {
    const pair = BONE_OF[pc.part];
    if (!pair) continue;
    const c = Math.max(4, Math.round((variant.n * Math.pow(pc.area, 0.85)) / tot));
    const fo = frameOf(BASE_JOINTS, pair);
    const k = kindOfPart(pc.part);
    const placed: SamplePoint[] = [];

    for (let i = 0; i < c; i++) {
      const ue = rng() < variant.edge && pc.edge.length > 8;
      const src = ue ? pc.edge : pc.inner.length ? pc.inner : pc.edge;
      if (!src.length) continue;
      let best = src[0];
      let bd = -1;
      for (let t = 0; t < 3; t++) {
        const q = src[(rng() * src.length) | 0];
        let md = 1e9;
        for (let j = Math.max(0, placed.length - 30); j < placed.length; j++) {
          const dx = placed[j].x - q.x;
          const dy = placed[j].y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < md) md = d2;
        }
        if (md > bd) {
          bd = md;
          best = q;
        }
      }
      placed.push(best);
      const w = toWorld([best.x, best.y]);
      const ddx = best.x - fo.A[0];
      const ddy = best.y - fo.A[1];
      LP.push({
        pair,
        u: ddx * fo.ex[0] + ddy * fo.ex[1],
        v: -ddx * fo.ex[1] + ddy * fo.ex[0],
      });
      P.push([w[0], w[1], k, variant.e * (0.7 + 0.6 * rng())]);
      const fp = pc.part === 'faceplate';
      INF.push({
        t: best.t,
        edge: ue,
        fp,
        part: pc.part,
        ...paletteForPart(variant.id, pc.part, fp, faceMode, rng),
        mix: 0,
        cool: -9,
        sourceTileIdx: pc.sourceTileIdx,
      });
    }
  }

  const B: Array<[number, number, number, number]> = [];
  for (let i = 0; i < P.length; i++) {
    const d: Array<[number, number]> = [];
    for (let j = 0; j < P.length; j++) {
      if (j === i) continue;
      const q = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
      if (q < 40) d.push([q, j]);
    }
    d.sort((a, b) => a[0] - b[0]);
    for (const [q, j] of d.slice(0, variant.K)) {
      B.push([i, j, Math.max(4, q * 0.98), 0.35 + 0.6 * variant.laws.bond]);
    }
  }

  const seen = new Set<string>();
  const Bu = B.filter((b) => {
    const k = b[0] < b[1] ? `${b[0]}-${b[1]}` : `${b[1]}-${b[0]}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return { P, B: Bu, LP, INF };
}

export async function buildFigure(
  variant: GlyphmanVariant,
  model: ModelId,
  faceMode: FaceMode,
  rng: () => number,
  atlasSrc = ATLAS_SRC,
): Promise<FigureData> {
  const pcs = await loadAtlasModelAssets(model, atlasSrc);
  return sampleFigureFromPieces(variant, pcs, faceMode, rng);
}
