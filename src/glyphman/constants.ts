import type {
  GlyphmanTelemetryPoint,
  GlyphmanVariant,
  JointMap,
  JointName,
  MediumId,
  MediumSpec,
  ModelId,
  Point2D,
} from './types';

export const ENGINE_WORLD_W = 640;
export const ENGINE_WORLD_H = 800;

export const MAX_PARTICLES = 900;
export const MAX_BONDS_BUFFER = 6000;
export const MAX_CHILDREN = 120;
export const MAX_HISTORY = 240;

export const MODELS: ModelId[] = ['codex', 'reliquary', 'spore', 'automaton'];

export const VARIANTS: GlyphmanVariant[] = [
  {
    id: 'skeleton',
    lesson: 'analogous blend',
    edge: 0.9,
    name: 'Skeleton',
    n: 190,
    spread: 0.18,
    K: 2,
    e: 1.5,
    laws: { bond: 0.8, drag: 0.94, mobility: 0.55 },
    note: 'thin bonded chains',
  },
  {
    id: 'cardboard',
    lesson: 'complementary clash',
    edge: 0.15,
    name: 'Cardboard',
    n: 420,
    spread: 1,
    K: 4,
    e: 1.2,
    laws: { bond: 0.95, drag: 0.86, mobility: 0.25, mass: 2.2 },
    note: 'stiff dry lattice',
  },
  {
    id: 'jelly',
    lesson: 'primary triad + oil resist',
    edge: 0.35,
    name: 'Jelly',
    n: 340,
    spread: 1,
    K: 3,
    e: 1.8,
    laws: { bond: 0.3, drag: 0.975, mobility: 1.2 },
    water: true,
    note: 'loose bonds in a puddle',
  },
  {
    id: 'swarm',
    lesson: 'split-complement + alcohol bloom',
    edge: 0.3,
    name: 'Swarm',
    n: 460,
    spread: 1,
    K: 1,
    e: 2.1,
    laws: { bond: 0.12, drag: 0.95, mobility: 1.5 },
    note: 'barely held cloud',
  },
  {
    id: 'storm',
    lesson: 'ink + alcohol blooms',
    edge: 0.55,
    name: 'Storm',
    n: 260,
    spread: 0.6,
    K: 2,
    e: 1.7,
    laws: { bond: 0.6, drag: 0.93, mobility: 0.9 },
    storm: true,
    note: 'weather shakes the body',
  },
];

export const BASE_JOINTS: JointMap = {
  head: [412, 273],
  neck: [412, 330],
  shR: [355, 338],
  shL: [469, 338],
  elR: [352, 440],
  elL: [472, 440],
  wrR: [330, 578],
  wrL: [494, 578],
  tipR: [330, 592],
  tipL: [494, 592],
  hip: [413, 520],
  hipR: [386, 538],
  hipL: [438, 538],
  knR: [380, 690],
  knL: [452, 690],
  anR: [372, 846],
  anL: [452, 846],
  toeR: [272, 850],
  toeL: [552, 850],
};

export const BONE_OF: Record<string, [JointName, JointName]> = {
  head: ['head', 'head'],
  faceplate: ['head', 'head'],
  accessories: ['head', 'head'],
  neck: ['neck', 'head'],
  torso: ['neck', 'hip'],
  pelvis: ['hipR', 'hipL'],
  'back-upper': ['shR', 'elR'],
  'front-upper': ['shL', 'elL'],
  'back-lower': ['elR', 'wrR'],
  'front-lower': ['elL', 'wrL'],
  'leg-b-upper': ['hipR', 'knR'],
  'leg-b-lower': ['knR', 'anR'],
  'leg-b-foot': ['anR', 'toeR'],
  'leg-a-upper': ['hipL', 'knL'],
  'leg-a-lower': ['knL', 'anL'],
  'leg-a-foot': ['anL', 'toeL'],
};

export const JOINT_PARENT: Partial<Record<JointName, JointName>> = {
  neck: 'hip',
  head: 'neck',
  shR: 'neck',
  shL: 'neck',
  elR: 'shR',
  elL: 'shL',
  wrR: 'elR',
  wrL: 'elL',
  tipR: 'wrR',
  tipL: 'wrL',
  hipR: 'hip',
  hipL: 'hip',
  knR: 'hipR',
  knL: 'hipL',
  anR: 'knR',
  anL: 'knL',
  toeR: 'anR',
  toeL: 'anL',
};

export const POSE_HANDLES: JointName[] = [
  'head',
  'neck',
  'hip',
  'elR',
  'elL',
  'wrR',
  'wrL',
  'knR',
  'knL',
  'anR',
  'anL',
];

export function kindOfPart(part: string): number {
  if (/head|face|access/.test(part)) return 0;
  if (/torso|neck|pelvis/.test(part)) return 1;
  if (/upper$|lower$/.test(part) && /back|front/.test(part)) return 2;
  if (/foot/.test(part)) return 4;
  return 3;
}

export function toWorld(p: Point2D): Point2D {
  return [320 + (p[0] - 412) * 0.85, 110 + (p[1] - 232) * 0.85];
}

export function toRig(w: Point2D): Point2D {
  return [(w[0] - 320) / 0.85 + 412, (w[1] - 110) / 0.85 + 232];
}

export const RYB_STOPS: Array<[number, number]> = [
  [0, 0],
  [60, 30],
  [120, 60],
  [180, 120],
  [240, 220],
  [300, 280],
  [360, 360],
];

export const MEDIUM_ORDER: MediumId[] = [
  'watercolor',
  'gouache',
  'ink',
  'oil',
  'alcohol',
  'graphite',
];

export const MEDS: Record<MediumId, MediumSpec> = {
  watercolor: { s: 70, l: 56, a: 0.62, w: 1, bleed: 1.5 },
  gouache: { s: 62, l: 46, a: 0.95, w: 0, bleed: 0.9 },
  ink: { s: 30, l: 20, a: 0.95, w: 1, bleed: 0.3 },
  oil: { s: 78, l: 36, a: 0.95, w: 0, bleed: 0.5 },
  alcohol: { s: 22, l: 74, a: 0.5, w: 1, bleed: 2 },
  graphite: { s: 4, l: 30, a: 0.85, w: 0, bleed: 0 },
};

export const GLYPHS: string[] = [
  'aeoucnmrsxzv',
  '@#%&80B$',
  '/|\\-~_=<>',
  ".:,;i!l'`",
  '*+xXtT',
  'oO0QDGC',
];

export const PALETTE = {
  brass: '#c8a24a',
  brassDim: '#8a6f2e',
  ink: '#1c1a16',
  bar: '#26221b',
  panel: '#221f19',
  card: '#2a261e',
  btn: '#302b21',
  paper: '#e8ddc5',
  paperMuted: '#c6baa0',
  quorum: '#6eaa96',
  spore: '#b89448',
  oxide: '#c16c52',
  cobalt: '#6d94c4',
  plum: '#a979ba',
  moss: '#8ca675',
  graphite: '#8c8678',
} as const;

export const MEDIUM_COLORS: Record<MediumId, string> = {
  watercolor: '#6eaa96',
  gouache: '#c8a24a',
  ink: '#a4947a',
  oil: '#c16c52',
  alcohol: '#9db4c8',
  graphite: '#6f695d',
};

export function createSeededRng(seed = 12345): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildGlyphmanCsv(history: GlyphmanTelemetryPoint[]): string {
  const header = [
    'tick',
    'elapsed_sec',
    'variant',
    'model',
    'life',
    'bonds',
    'dividing',
    'quorum',
    'spores',
    'eps',
    'bacilli',
    'ciliates',
    'amoebae',
    'phage',
    'offspring',
    'muds',
    'repels',
    'gen_max',
    'gen_avg',
    'species',
    'mean_fitness',
    'gol_alive',
    'mutations',
    'deaths',
    ...MEDIUM_ORDER.map((m) => `med_${m}`),
  ];
  const rows = history.map((pt) => [
    pt.tick,
    pt.elapsedSec.toFixed(2),
    pt.variant,
    pt.model,
    pt.life,
    pt.bonds,
    pt.dividing,
    pt.quorum,
    pt.spores,
    pt.eps,
    pt.bac,
    pt.cil,
    pt.amo,
    pt.phg,
    pt.offspring,
    pt.muds,
    pt.repels,
    pt.genMax,
    pt.genAvg.toFixed(2),
    pt.speciesCount,
    pt.meanFitness.toFixed(3),
    pt.golAlive,
    pt.mutations,
    pt.deaths,
    ...MEDIUM_ORDER.map((m) => pt.mediaCounts[m] ?? 0),
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
