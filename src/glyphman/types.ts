export type VariantId = 'skeleton' | 'cardboard' | 'jelly' | 'swarm' | 'storm';

export type ModelId = 'codex' | 'reliquary' | 'spore' | 'automaton';

export type FaceMode = 'purple' | 'green' | 'orig';

export type MediumId = 'watercolor' | 'gouache' | 'ink' | 'oil' | 'alcohol' | 'graphite';

export type RenderMode = 'hybrid' | 'masks' | 'glyphs';

export type AtlasCategory = 'all' | 'geometry' | 'anatomy' | 'frame' | 'organic';

export type AtlasPartSlot = 'head' | 'torso' | 'limbs' | 'spores';

export interface AtlasTileMeta {
  idx: number;
  density: number;
  aspect: number;
  edgeRatio: number;
  cat: Exclude<AtlasCategory, 'all'>;
}

export type AtlasBindings = Partial<Record<AtlasPartSlot, number>>;

export type JointName =
  | 'head'
  | 'neck'
  | 'shR'
  | 'shL'
  | 'elR'
  | 'elL'
  | 'wrR'
  | 'wrL'
  | 'tipR'
  | 'tipL'
  | 'hip'
  | 'hipR'
  | 'hipL'
  | 'knR'
  | 'knL'
  | 'anR'
  | 'anL'
  | 'toeR'
  | 'toeL';

export type Point2D = [number, number];

export type JointMap = Record<JointName, Point2D>;

export interface EngineLawConfig {
  bond: number;
  drag: number;
  mobility: number;
  mass?: number;
}

export interface GlyphmanVariant {
  id: VariantId;
  name: string;
  lesson: string;
  note: string;
  n: number;
  edge: number;
  spread: number;
  K: number;
  e: number;
  laws: EngineLawConfig;
  water?: boolean;
  storm?: boolean;
}

export interface LocalPoseItem {
  pair: [JointName, JointName];
  u: number;
  v: number;
}

export interface ParticleInfo {
  hue: number;
  sat: number;
  med: MediumId;
  t: number;
  edge: boolean;
  fp: boolean;
  part: string;
  mix: number;
  cool: number;
  child?: boolean;
  sourceTileIdx?: number;
}

export interface FigureData {
  P: Array<[number, number, number, number]>;
  B: Array<[number, number, number, number]>;
  LP: LocalPoseItem[];
  INF: ParticleInfo[];
}

export interface WalkKeys {
  w: number;
  a: number;
  s: number;
  d: number;
}

export interface MediumSpec {
  s: number;
  l: number;
  a: number;
  w: number;
  bleed: number;
}

export type GolRuleId = 'conway' | 'highlife' | 'coral' | 'seeds';

export type GolPatternId = 'r-pentomino' | 'glider' | 'pulsar' | 'replicator' | 'soup';

export interface GolRuleSpec {
  id: GolRuleId;
  name: string;
  notation: string;
  birth: number[];
  survive: number[];
  description: string;
}

export interface Genome {
  id: number;
  lineageId: number;
  parentId: number | null;
  generation: number;
  tileIdx: number;
  hue: number;
  med: MediumId;
  metabolism: number;
  chemotaxis: number;
  reproThreshold: number;
  mutRate: number;
  energy: number;
  fitness: number;
  age: number;
}

export interface EvolutionConfig {
  enabled: boolean;
  mutationRate: number;
  selectionPressure: number;
  golEnabled: boolean;
  golVisible: boolean;
  golRule: GolRuleId;
}

export interface EvolutionClade {
  lineageId: number;
  signatureTile: number;
  count: number;
  avgGen: number;
  meanFitness: number;
  dominantMed: MediumId;
  avgHue: number;
}

export interface GlyphmanTelemetryPoint {
  tick: number;
  elapsedSec: number;
  life: number;
  bonds: number;
  dividing: number;
  quorum: number;
  spores: number;
  eps: number;
  bac: number;
  cil: number;
  amo: number;
  phg: number;
  offspring: number;
  muds: number;
  repels: number;
  genMax: number;
  genAvg: number;
  speciesCount: number;
  meanFitness: number;
  golAlive: number;
  mutations: number;
  deaths: number;
  variant: VariantId;
  model: ModelId;
  mediaCounts: Record<MediumId, number>;
}

export interface GlyphmanBridgeWindow extends Window {
  eval: (code: string) => unknown;
  __gm?: (buf: Float32Array) => number;
  __gb?: (buf: Uint16Array) => number;
  __seed?: (
    P: Array<[number, number, number, number]>,
    B: Array<[number, number, number, number]>,
    L: Array<EngineLawConfig & { mass: number }>,
  ) => number[];
  __pose?: (ids: number[], xy: Float32Array) => void;
  __rest?: () => void;
  __push?: (buf: Float32Array, n: number) => void;
  __spawn?: (x: number, y: number, k: number, e: number, a: number, b: number) => number;
  __kill?: (id: number) => void;
  __clamp?: (pad?: number) => void;
}
