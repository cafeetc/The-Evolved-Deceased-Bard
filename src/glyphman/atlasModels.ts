import { BASE_JOINTS } from './constants';
import { ATLAS_COUNT } from './atlas';
import type { JointMap, ModelId, Point2D } from './types';

export interface AtlasPartMapping {
  part: string;
  tileIdx: number;
  widthScale: number;
  lengthPad: number;
  rotate90?: boolean;
  /** Weight multiplier for how many simulation particles are allocated to this part */
  densityWeight: number;
}

export interface AtlasModelSpec {
  id: ModelId;
  name: string;
  subtitle: string;
  parts: AtlasPartMapping[];
}

export const ATLAS_MODEL_SPECS: Record<ModelId, AtlasModelSpec> = {
  codex: {
    id: 'codex',
    name: 'Codex',
    subtitle: 'skull & mandala rig',
    parts: [
      { part: 'head', tileIdx: 14, widthScale: 1.0, lengthPad: 1.15, densityWeight: 1.35 },
      { part: 'faceplate', tileIdx: 16, widthScale: 0.72, lengthPad: 0.85, densityWeight: 0.65 },
      { part: 'accessories', tileIdx: 4, widthScale: 1.18, lengthPad: 1.05, densityWeight: 0.55 },
      { part: 'neck', tileIdx: 11, widthScale: 0.78, lengthPad: 1.0, densityWeight: 0.55 },
      { part: 'torso', tileIdx: 4, widthScale: 1.08, lengthPad: 1.04, densityWeight: 2.15 },
      { part: 'pelvis', tileIdx: 49, widthScale: 1.25, lengthPad: 1.35, densityWeight: 1.1 },
      { part: 'back-upper', tileIdx: 15, widthScale: 0.92, lengthPad: 1.02, densityWeight: 0.85 },
      { part: 'front-upper', tileIdx: 35, widthScale: 0.92, lengthPad: 1.02, densityWeight: 0.85 },
      { part: 'back-lower', tileIdx: 41, widthScale: 0.88, lengthPad: 1.02, densityWeight: 0.8 },
      { part: 'front-lower', tileIdx: 57, widthScale: 0.88, lengthPad: 1.02, densityWeight: 0.8 },
      { part: 'leg-b-upper', tileIdx: 58, widthScale: 0.96, lengthPad: 1.02, densityWeight: 1.15 },
      { part: 'leg-a-upper', tileIdx: 74, widthScale: 0.96, lengthPad: 1.02, densityWeight: 1.15 },
      { part: 'leg-b-lower', tileIdx: 77, widthScale: 0.88, lengthPad: 1.02, densityWeight: 1.0 },
      { part: 'leg-a-lower', tileIdx: 100, widthScale: 0.88, lengthPad: 1.02, densityWeight: 1.0 },
      { part: 'leg-b-foot', tileIdx: 27, widthScale: 0.95, lengthPad: 1.0, densityWeight: 0.7 },
      { part: 'leg-a-foot', tileIdx: 30, widthScale: 0.95, lengthPad: 1.0, densityWeight: 0.7 },
    ],
  },
  reliquary: {
    id: 'reliquary',
    name: 'Reliquary',
    subtitle: 'sacred geometry frame',
    parts: [
      { part: 'head', tileIdx: 48, widthScale: 1.05, lengthPad: 1.15, densityWeight: 1.3 },
      { part: 'faceplate', tileIdx: 31, widthScale: 0.72, lengthPad: 0.88, densityWeight: 0.7 },
      { part: 'accessories', tileIdx: 5, widthScale: 1.24, lengthPad: 1.12, densityWeight: 0.65 },
      { part: 'neck', tileIdx: 11, widthScale: 0.82, lengthPad: 1.0, densityWeight: 0.5 },
      { part: 'torso', tileIdx: 0, widthScale: 1.14, lengthPad: 1.04, densityWeight: 2.3 },
      { part: 'pelvis', tileIdx: 125, widthScale: 1.3, lengthPad: 1.35, densityWeight: 1.15 },
      { part: 'back-upper', tileIdx: 64, widthScale: 0.94, lengthPad: 1.02, densityWeight: 0.82 },
      { part: 'front-upper', tileIdx: 79, widthScale: 0.94, lengthPad: 1.02, densityWeight: 0.82 },
      { part: 'back-lower', tileIdx: 87, widthScale: 0.9, lengthPad: 1.02, densityWeight: 0.78 },
      { part: 'front-lower', tileIdx: 110, widthScale: 0.9, lengthPad: 1.02, densityWeight: 0.78 },
      { part: 'leg-b-upper', tileIdx: 64, widthScale: 1.0, lengthPad: 1.02, densityWeight: 1.1 },
      { part: 'leg-a-upper', tileIdx: 79, widthScale: 1.0, lengthPad: 1.02, densityWeight: 1.1 },
      { part: 'leg-b-lower', tileIdx: 114, widthScale: 0.92, lengthPad: 1.02, densityWeight: 0.95 },
      { part: 'leg-a-lower', tileIdx: 116, widthScale: 0.92, lengthPad: 1.02, densityWeight: 0.95 },
      { part: 'leg-b-foot', tileIdx: 164, widthScale: 0.98, lengthPad: 1.0, densityWeight: 0.72 },
      { part: 'leg-a-foot', tileIdx: 182, widthScale: 0.98, lengthPad: 1.0, densityWeight: 0.72 },
    ],
  },
  spore: {
    id: 'spore',
    name: 'Spore',
    subtitle: 'organic colony body',
    parts: [
      { part: 'head', tileIdx: 604, widthScale: 1.12, lengthPad: 1.15, densityWeight: 1.4 },
      { part: 'faceplate', tileIdx: 567, widthScale: 0.78, lengthPad: 0.85, densityWeight: 0.7 },
      { part: 'accessories', tileIdx: 645, widthScale: 1.28, lengthPad: 1.12, densityWeight: 0.65 },
      { part: 'neck', tileIdx: 593, widthScale: 0.85, lengthPad: 1.05, densityWeight: 0.6 },
      { part: 'torso', tileIdx: 620, widthScale: 1.22, lengthPad: 1.08, densityWeight: 2.25 },
      { part: 'pelvis', tileIdx: 585, widthScale: 1.32, lengthPad: 1.4, densityWeight: 1.2 },
      { part: 'back-upper', tileIdx: 642, widthScale: 0.98, lengthPad: 1.04, densityWeight: 0.85 },
      { part: 'front-upper', tileIdx: 643, widthScale: 0.98, lengthPad: 1.04, densityWeight: 0.85 },
      { part: 'back-lower', tileIdx: 668, widthScale: 0.94, lengthPad: 1.04, densityWeight: 0.8 },
      { part: 'front-lower', tileIdx: 672, widthScale: 0.94, lengthPad: 1.04, densityWeight: 0.8 },
      { part: 'leg-b-upper', tileIdx: 706, widthScale: 1.02, lengthPad: 1.04, densityWeight: 1.1 },
      { part: 'leg-a-upper', tileIdx: 722, widthScale: 1.02, lengthPad: 1.04, densityWeight: 1.1 },
      { part: 'leg-b-lower', tileIdx: 728, widthScale: 0.94, lengthPad: 1.04, densityWeight: 0.95 },
      { part: 'leg-a-lower', tileIdx: 642, widthScale: 0.94, lengthPad: 1.04, densityWeight: 0.95 },
      { part: 'leg-b-foot', tileIdx: 659, widthScale: 1.0, lengthPad: 1.0, densityWeight: 0.75 },
      { part: 'leg-a-foot', tileIdx: 660, widthScale: 1.0, lengthPad: 1.0, densityWeight: 0.75 },
    ],
  },
  automaton: {
    id: 'automaton',
    name: 'Automaton',
    subtitle: 'skeletal anatomy frame',
    parts: [
      { part: 'head', tileIdx: 23, widthScale: 1.02, lengthPad: 1.18, densityWeight: 1.35 },
      { part: 'faceplate', tileIdx: 16, widthScale: 0.74, lengthPad: 0.88, densityWeight: 0.6 },
      { part: 'accessories', tileIdx: 51, widthScale: 1.15, lengthPad: 1.04, densityWeight: 0.6 },
      { part: 'neck', tileIdx: 35, widthScale: 0.74, lengthPad: 1.02, densityWeight: 0.55 },
      { part: 'torso', tileIdx: 8, widthScale: 1.05, lengthPad: 1.06, densityWeight: 2.15 },
      { part: 'pelvis', tileIdx: 18, widthScale: 1.25, lengthPad: 1.35, densityWeight: 1.05 },
      { part: 'back-upper', tileIdx: 91, widthScale: 0.88, lengthPad: 1.04, densityWeight: 0.85 },
      { part: 'front-upper', tileIdx: 110, widthScale: 0.88, lengthPad: 1.04, densityWeight: 0.85 },
      { part: 'back-lower', tileIdx: 114, widthScale: 0.82, lengthPad: 1.04, densityWeight: 0.8 },
      { part: 'front-lower', tileIdx: 116, widthScale: 0.82, lengthPad: 1.04, densityWeight: 0.8 },
      { part: 'leg-b-upper', tileIdx: 87, widthScale: 0.92, lengthPad: 1.04, densityWeight: 1.15 },
      { part: 'leg-a-upper', tileIdx: 91, widthScale: 0.92, lengthPad: 1.04, densityWeight: 1.15 },
      { part: 'leg-b-lower', tileIdx: 100, widthScale: 0.84, lengthPad: 1.04, densityWeight: 1.0 },
      { part: 'leg-a-lower', tileIdx: 110, widthScale: 0.84, lengthPad: 1.04, densityWeight: 1.0 },
      { part: 'leg-b-foot', tileIdx: 34, widthScale: 0.95, lengthPad: 1.0, densityWeight: 0.7 },
      { part: 'leg-a-foot', tileIdx: 40, widthScale: 0.95, lengthPad: 1.0, densityWeight: 0.7 },
    ],
  },
};

export interface AtlasPartRigBox {
  part: string;
  tileIdx: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  angle: number;
  area: number;
}

function segmentBox(
  a: Point2D,
  b: Point2D,
  baseWidth: number,
  lengthPad: number,
): { cx: number; cy: number; w: number; h: number; angle: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.max(20, Math.hypot(dx, dy));
  // Local tile vertical axis (Y) aligns along the bone direction vector (a -> b)
  const angle = Math.atan2(dy, dx) - Math.PI * 0.5;
  return {
    cx: (a[0] + b[0]) * 0.5,
    cy: (a[1] + b[1]) * 0.5,
    w: baseWidth,
    h: len * lengthPad,
    angle,
  };
}

/**
 * Computes anatomical rig-space placement rectangles for every part of a
 * given Atlas-Native model, anchored directly to the 19-joint skeleton.
 */
export function buildAtlasPartBoxes(
  model: ModelId,
  joints: JointMap = BASE_JOINTS,
): AtlasPartRigBox[] {
  const spec = ATLAS_MODEL_SPECS[model];
  const out: AtlasPartRigBox[] = [];

  for (const pm of spec.parts) {
    const safeTile = Math.max(0, Math.min(ATLAS_COUNT - 1, pm.tileIdx | 0));
    let box: { cx: number; cy: number; w: number; h: number; angle: number };

    switch (pm.part) {
      case 'head':
        box = {
          cx: joints.head[0],
          cy: joints.head[1] - 10,
          w: 76 * pm.widthScale,
          h: 96 * pm.lengthPad,
          angle: 0,
        };
        break;
      case 'faceplate':
        box = {
          cx: joints.head[0],
          cy: joints.head[1] - 6,
          w: 50 * pm.widthScale,
          h: 58 * pm.lengthPad,
          angle: 0,
        };
        break;
      case 'accessories':
        box = {
          cx: joints.head[0],
          cy: joints.head[1] - 46,
          w: 84 * pm.widthScale,
          h: 48 * pm.lengthPad,
          angle: 0,
        };
        break;
      case 'neck':
        box = segmentBox(joints.neck, joints.head, 36 * pm.widthScale, pm.lengthPad);
        break;
      case 'torso':
        box = segmentBox(joints.neck, joints.hip, 134 * pm.widthScale, pm.lengthPad);
        break;
      case 'pelvis':
        box = {
          cx: joints.hip[0],
          cy: joints.hip[1] + 12,
          w: 112 * pm.widthScale,
          h: 58 * pm.lengthPad,
          angle: 0,
        };
        break;
      case 'back-upper':
        box = segmentBox(joints.shR, joints.elR, 42 * pm.widthScale, pm.lengthPad);
        break;
      case 'front-upper':
        box = segmentBox(joints.shL, joints.elL, 42 * pm.widthScale, pm.lengthPad);
        break;
      case 'back-lower':
        box = segmentBox(joints.elR, joints.wrR, 36 * pm.widthScale, pm.lengthPad);
        break;
      case 'front-lower':
        box = segmentBox(joints.elL, joints.wrL, 36 * pm.widthScale, pm.lengthPad);
        break;
      case 'leg-b-upper':
        box = segmentBox(joints.hipR, joints.knR, 52 * pm.widthScale, pm.lengthPad);
        break;
      case 'leg-a-upper':
        box = segmentBox(joints.hipL, joints.knL, 52 * pm.widthScale, pm.lengthPad);
        break;
      case 'leg-b-lower':
        box = segmentBox(joints.knR, joints.anR, 42 * pm.widthScale, pm.lengthPad);
        break;
      case 'leg-a-lower':
        box = segmentBox(joints.knL, joints.anL, 42 * pm.widthScale, pm.lengthPad);
        break;
      case 'leg-b-foot':
        box = {
          cx: (joints.anR[0] + joints.toeR[0]) * 0.5,
          cy: (joints.anR[1] + joints.toeR[1]) * 0.5,
          w: Math.max(82, Math.abs(joints.anR[0] - joints.toeR[0])) * pm.widthScale,
          h: 34 * pm.lengthPad,
          angle: 0,
        };
        break;
      case 'leg-a-foot':
        box = {
          cx: (joints.anL[0] + joints.toeL[0]) * 0.5,
          cy: (joints.anL[1] + joints.toeL[1]) * 0.5,
          w: Math.max(82, Math.abs(joints.anL[0] - joints.toeL[0])) * pm.widthScale,
          h: 34 * pm.lengthPad,
          angle: 0,
        };
        break;
      default:
        box = { cx: joints.hip[0], cy: joints.hip[1], w: 48, h: 48, angle: 0 };
    }

    out.push({
      part: pm.part,
      tileIdx: safeTile,
      ...box,
      area: box.w * box.h * pm.densityWeight,
    });
  }

  return out;
}
