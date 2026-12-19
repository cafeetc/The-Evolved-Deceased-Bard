import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLAS_COUNT,
  buildAtlasPools,
  filterAtlasTiles,
  getTileRect,
  parseAtlasMeta,
  pickMaskTile,
  resolvePartSlot,
} from './atlas';
import { ATLAS_MODEL_SPECS, buildAtlasPartBoxes } from './atlasModels';
import {
  clearLifeGrid,
  countAliveCells,
  createLifeGrid,
  depositParticleLife,
  depositTrailAtWorld,
  sampleNutrientAtWorld,
  sampleNutrientGradient,
  seedLifePattern,
  stepLifeGrid,
} from './lifeEngine';
import {
  computeTopClades,
  createEvolutionState,
  crossoverAndMutate,
  seedGenomeForParticle,
  stepEvolutionTick,
  triggerMutationWave,
} from './evolution';
import {
  BASE_JOINTS,
  MODELS,
  VARIANTS,
  buildGlyphmanCsv,
  createSeededRng,
  kindOfPart,
  toRig,
  toWorld,
} from './constants';
import {
  createArtPhysicsState,
  hueDelta,
  mixMed,
  paletteForPart,
  resolveParticleFill,
  rybToHsl,
  stepArtPhysics,
} from './artPhysics';
import {
  cloneJoints,
  createWalkState,
  dragJoint,
  sampleFigureFromPieces,
  stepWalkPose,
  writePosePositions,
} from './skeleton';

test('rybToHsl maps painter primaries accurately', () => {
  assert.equal(rybToHsl(0), 0);
  assert.equal(rybToHsl(60), 30);
  assert.equal(rybToHsl(120), 60);
  assert.equal(rybToHsl(180), 120);
  assert.equal(rybToHsl(240), 220);
  assert.equal(rybToHsl(300), 280);
  assert.equal(rybToHsl(360), 0);
});

test('hueDelta wraps to signed [-180, 180] interval', () => {
  assert.equal(hueDelta(10, 350), -20);
  assert.equal(hueDelta(350, 10), 20);
  assert.equal(hueDelta(0, 120), 120);
});

test('mixMed resolves medium mixing rules deterministically', () => {
  assert.equal(mixMed('gouache', 'watercolor'), 'gouache');
  assert.equal(mixMed('watercolor', 'gouache'), 'gouache');
  assert.equal(mixMed('ink', 'watercolor'), 'watercolor');
  assert.equal(mixMed('gouache', 'oil'), 'oil');
  assert.equal(mixMed('alcohol', 'watercolor'), 'watercolor');
  assert.equal(mixMed('oil', 'oil'), 'oil');
});

test('toWorld and toRig are exact inverses', () => {
  const sample: [number, number] = [355, 440];
  const world = toWorld(sample);
  const back = toRig(world);
  assert.ok(Math.abs(back[0] - sample[0]) < 1e-6);
  assert.ok(Math.abs(back[1] - sample[1]) < 1e-6);
});

test('kindOfPart assigns engine material kinds by anatomy', () => {
  assert.equal(kindOfPart('head'), 0);
  assert.equal(kindOfPart('faceplate'), 0);
  assert.equal(kindOfPart('torso'), 1);
  assert.equal(kindOfPart('pelvis'), 1);
  assert.equal(kindOfPart('back-upper'), 2);
  assert.equal(kindOfPart('front-lower'), 2);
  assert.equal(kindOfPart('leg-a-upper'), 3);
  assert.equal(kindOfPart('leg-b-foot'), 4);
});

test('dragJoint translates whole figure on hip and rotates descendants on elbow', () => {
  const joints = cloneJoints(BASE_JOINTS);
  const origHeadY = joints.head[1];
  dragJoint(joints, 'hip', joints.hip[0] + 20, joints.hip[1] - 10);
  assert.equal(joints.head[1], origHeadY - 10);

  const j2 = cloneJoints(BASE_JOINTS);
  const lenBefore = Math.hypot(j2.wrR[0] - j2.elR[0], j2.wrR[1] - j2.elR[1]);
  dragJoint(j2, 'elR', j2.shR[0] + 90, j2.shR[1]);
  const lenAfter = Math.hypot(j2.wrR[0] - j2.elR[0], j2.wrR[1] - j2.elR[1]);
  assert.ok(Math.abs(lenBefore - lenAfter) < 1e-6);
});

test('stepWalkPose advances figure horizontally and settles when keys release', () => {
  const ws = createWalkState();
  const joints = cloneJoints(BASE_JOINTS);
  const res1 = stepWalkPose(ws, joints, { w: 0, a: 0, s: 0, d: 1 }, 0.05);
  assert.ok(res1 !== null);
  assert.ok(res1.joints.hip[0] > joints.hip[0]);
  assert.equal(res1.settled, false);

  let settled = false;
  let cur = res1.joints;
  for (let i = 0; i < 40; i++) {
    const r = stepWalkPose(ws, cur, { w: 0, a: 0, s: 0, d: 0 }, 0.05);
    if (!r) break;
    cur = r.joints;
    if (r.settled) {
      settled = true;
      break;
    }
  }
  assert.equal(settled, true);
});

test('stepArtPhysics pushes analogous hues together, repels complements, and spawns mixed offspring', () => {
  const state = createArtPhysicsState(16);
  const buf = new Float32Array(2 * 8);
  // Particle 0 at (100, 100), Particle 1 at (106, 100) — d = 6 < 9
  buf[0] = 100;
  buf[1] = 100;
  buf[2] = 1;
  buf[3] = 1.5;
  buf[7] = 1;

  buf[8] = 106;
  buf[9] = 100;
  buf[10] = 1;
  buf[11] = 1.5;
  buf[15] = 2;

  // Complementary hues: 0 and 180 -> should repel and dull saturation
  state.info.set(1, { hue: 0, sat: 0.9, med: 'gouache', t: 0.5, edge: false, fp: false, part: 'torso', mix: 1.3, cool: -9 });
  state.info.set(2, { hue: 180, sat: 0.9, med: 'gouache', t: 0.5, edge: false, fp: false, part: 'torso', mix: 1.3, cool: -9 });

  let spawned = 0;
  const pairs = stepArtPhysics(state, buf, 2, 0.05, 5, true, {
    spawn: () => {
      spawned++;
      return 99;
    },
    rng: () => 0.5,
  });
  assert.equal(pairs, 1);
  assert.equal(spawned, 1);
  assert.equal(state.births, 1);
  assert.equal(state.muds, 1);
  assert.equal(state.info.get(99)?.med, 'graphite');
  assert.ok(state.pushBuf[0] < 0);
  assert.ok(state.pushBuf[2] > 0);
});

test('sampleFigureFromPieces builds consistent particles, bonds, and local pose frames', () => {
  const pieces = [
    {
      part: 'torso',
      inner: [
        { x: 400, y: 400, t: 0.4 },
        { x: 412, y: 420, t: 0.6 },
        { x: 424, y: 440, t: 0.5 },
        { x: 410, y: 460, t: 0.5 },
      ],
      edge: [
        { x: 390, y: 390, t: 0.2 },
        { x: 430, y: 460, t: 0.2 },
      ],
      area: 1200,
    },
    {
      part: 'head',
      inner: [
        { x: 412, y: 270, t: 0.7 },
        { x: 415, y: 275, t: 0.7 },
      ],
      edge: [{ x: 405, y: 268, t: 0.3 }],
      area: 500,
    },
  ];
  const fig = sampleFigureFromPieces(VARIANTS[0], pieces, 'purple', createSeededRng(42));
  assert.ok(fig.P.length >= 8);
  assert.equal(fig.LP.length, fig.P.length);
  assert.equal(fig.INF.length, fig.P.length);
  assert.ok(fig.B.length > 0);

  const xy = new Float32Array(fig.LP.length * 2);
  writePosePositions(BASE_JOINTS, fig.LP, xy);
  assert.ok(Math.abs(xy[0] - fig.P[0][0]) < 1e-3);
  assert.ok(Math.abs(xy[1] - fig.P[0][1]) < 1e-3);

  const fpPal = paletteForPart('skeleton', 'faceplate', true, 'green', () => 0.5);
  assert.equal(fpPal.hue, 180);
  const fill = resolveParticleFill(
    { ...fpPal, t: 0.5, edge: false, fp: true, part: 'faceplate', mix: 0, cool: 0 },
    12,
    2,
    'green',
    true,
  );
  assert.equal(fill.color, 'hsl(140,50%,36%)');
});

test('buildGlyphmanCsv outputs header and rows matching telemetry fields', () => {
  const csv = buildGlyphmanCsv([
    {
      tick: 120,
      elapsedSec: 4.5,
      life: 190,
      bonds: 260,
      dividing: 14,
      quorum: 9,
      spores: 2,
      eps: 45,
      bac: 70,
      cil: 5,
      amo: 2,
      phg: 3,
      offspring: 4,
      muds: 1,
      repels: 2,
      genMax: 5,
      genAvg: 1.8,
      speciesCount: 42,
      meanFitness: 0.912,
      golAlive: 184,
      mutations: 19,
      deaths: 3,
      variant: 'skeleton',
      model: 'codex',
      mediaCounts: {
        watercolor: 70,
        gouache: 10,
        ink: 100,
        oil: 0,
        alcohol: 0,
        graphite: 10,
      },
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].includes('gen_max,gen_avg,species,mean_fitness,gol_alive,mutations,deaths'));
  assert.ok(lines[0].includes('med_watercolor'));
  assert.ok(lines[1].startsWith('120,4.50,skeleton,codex,190,260'));
});

test('atlas grid math maps tile indices to exact 48x48 rectangles', () => {
  assert.deepEqual(getTileRect(0), { sx: 0, sy: 0, sw: 48, sh: 48, row: 0, col: 0 });
  assert.deepEqual(getTileRect(14), { sx: 672, sy: 0, sw: 48, sh: 48, row: 0, col: 14 });
  assert.deepEqual(getTileRect(843), { sx: 144, sy: 2016, sw: 48, sh: 48, row: 42, col: 3 });
  assert.equal(getTileRect(9999).row, 42);
  assert.equal(ATLAS_COUNT, 844);
});

test('atlas filtering and anatomical mask picking honor pinned bindings and pools', () => {
  const tiles = parseAtlasMeta([
    [0, 0.33, 1.0, 0.82, 'geometry'],
    [14, 0.45, 0.88, 0.42, 'frame'],
    [95, 0.28, 0.36, 0.46, 'anatomy'],
    [700, 0.52, 1.05, 0.22, 'organic'],
  ]);
  assert.equal(filterAtlasTiles(tiles, 'all').length, 4);
  assert.equal(filterAtlasTiles(tiles, 'organic')[0].idx, 700);
  assert.equal(resolvePartSlot('faceplate', false), 'head');
  assert.equal(resolvePartSlot('torso', false), 'torso');
  assert.equal(resolvePartSlot('leg-a-lower', false), 'limbs');
  assert.equal(resolvePartSlot('torso', true), 'spores');

  const pools = buildAtlasPools(tiles);
  assert.equal(pickMaskTile(5, 'head', false, { head: 14 }, pools), 14);
  assert.equal(pickMaskTile(5, 'torso', false, {}, pools), 0);
  assert.equal(pickMaskTile(5, 'back-upper', false, {}, pools), 95);
  assert.equal(pickMaskTile(5, 'child', true, {}, pools), 700);
});

test('Game of Life blinker oscillates with period 2 and nutrient coupling works', () => {
  const grid = createLifeGrid(16, 16);
  // Horizontal blinker at y=5, x=4,5,6
  grid.cells[5 * 16 + 4] = 1;
  grid.cells[5 * 16 + 5] = 1;
  grid.cells[5 * 16 + 6] = 1;
  const s1 = stepLifeGrid(grid, 'conway');
  assert.equal(s1.alive, 3);
  assert.equal(grid.cells[4 * 16 + 5], 1);
  assert.equal(grid.cells[5 * 16 + 5], 1);
  assert.equal(grid.cells[6 * 16 + 5], 1);
  assert.equal(grid.cells[5 * 16 + 4], 0);

  stepLifeGrid(grid, 'conway');
  assert.equal(grid.cells[5 * 16 + 4], 1);
  assert.equal(grid.cells[5 * 16 + 5], 1);
  assert.equal(grid.cells[5 * 16 + 6], 1);

  clearLifeGrid(grid);
  assert.equal(countAliveCells(grid), 0);
  assert.ok(seedLifePattern(grid, 'r-pentomino') === 5);
  assert.ok(seedLifePattern(grid, 'replicator') >= 12);

  depositParticleLife(grid, 320, 400, 2.0, true);
  assert.ok(sampleNutrientAtWorld(grid, 320, 400) >= 0.75);
});

test('HighLife rule B36/S23 births cells with 6 neighbors unlike Conway', () => {
  const conway = createLifeGrid(9, 9);
  const highlife = createLifeGrid(9, 9);
  // Give center (4,4) exactly 6 neighbors
  const nbrs: Array<[number, number]> = [
    [3, 3], [4, 3], [5, 3],
    [3, 4],         [5, 4],
            [4, 5],
  ];
  for (const [x, y] of nbrs) {
    conway.cells[y * 9 + x] = 1;
    highlife.cells[y * 9 + x] = 1;
  }
  stepLifeGrid(conway, 'conway');
  stepLifeGrid(highlife, 'highlife');
  assert.equal(conway.cells[4 * 9 + 4], 0);
  assert.equal(highlife.cells[4 * 9 + 4], 1);
});

test('Evolution engine performs crossover, morphological mutation, replication, and clade tracking', () => {
  const st = createEvolutionState();
  const pools = buildAtlasPools(
    parseAtlasMeta([
      [1, 0.3, 1.0, 0.7, 'geometry'],
      [2, 0.35, 1.0, 0.65, 'geometry'],
      [14, 0.48, 0.85, 0.3, 'frame'],
      [95, 0.28, 0.36, 0.46, 'anatomy'],
      [700, 0.52, 1.05, 0.22, 'organic'],
    ]),
  );
  const rng = createSeededRng(77);
  const info = new Map();
  info.set(1, { hue: 120, sat: 0.8, med: 'watercolor' as const, t: 0.5, edge: false, fp: false, part: 'torso', mix: 0, cool: -9 });
  info.set(2, { hue: 240, sat: 0.8, med: 'ink' as const, t: 0.5, edge: false, fp: false, part: 'limbs', mix: 0, cool: -9 });

  const g1 = seedGenomeForParticle(st, 1, info.get(1), { head: 14 }, pools, rng);
  const g2 = seedGenomeForParticle(st, 2, info.get(2), {}, pools, rng);
  const child = crossoverAndMutate(st, 3, g1, g2, 0.9, pools, 'torso', rng);
  assert.equal(child.generation, 1);
  assert.ok(st.mutations >= 1);
  assert.equal(st.maxGeneration, 1);

  const buf = new Float32Array(16);
  buf[0] = 300; buf[1] = 300; buf[2] = 1; buf[3] = 2.0; buf[4] = 3; buf[7] = 1;
  buf[8] = 320; buf[9] = 300; buf[10] = 2; buf[11] = 2.0; buf[12] = 2; buf[15] = 2;
  g1.energy = 2.5;
  g1.reproThreshold = 1.0;

  const children: number[] = [];
  let nextId = 10;
  const summary = stepEvolutionTick(st, buf, 2, info, 0.1, 0.5, 0.5, pools, children, {
    sampleNutrient: () => 1.0,
    spawnChild: () => nextId++,
    killOrganism: () => {},
    rng: () => 0.001,
  });
  assert.ok(summary.births >= 1);
  assert.ok(summary.meanFitness > 0.5);
  assert.ok(summary.speciesCount >= 1);

  const waveChanges = triggerMutationWave(st, pools, 1.0, rng);
  assert.ok(waveChanges >= 3);

  const clades = computeTopClades(st, 3);
  assert.ok(clades.length >= 1);
  assert.ok(clades[0].count >= 1);
});

test('life engine Physarum trails diffuse, decay, and guide chemotaxis gradient', () => {
  const grid = createLifeGrid();
  const [ex, ey] = sampleNutrientGradient(grid, 320, 400);
  assert.equal(ex, 0);
  assert.equal(ey, 0);

  // Deposit a trail at world center (320, 400) -> cell (32, 40)
  depositTrailAtWorld(grid, 320, 400, 0.8);
  const cx = Math.floor((320 / 640) * grid.cols);
  const cy = Math.floor((400 / 800) * grid.rows);
  const centerIdx = cy * grid.cols + cx;
  assert.ok(grid.trails[centerIdx] >= 0.79, 'trail should accumulate at deposited cell');

  // Step grid so trails diffuse into neighbors and decay at center
  stepLifeGrid(grid, 'conway');
  assert.ok(grid.trails[centerIdx] < 0.8, 'center trail should decay on step');
  assert.ok(grid.trails[centerIdx + 1] > 0, 'trail should diffuse into adjacent neighbor');

  // Place nutrient cluster to the right of (300, 400) -> check positive gx gradient
  clearLifeGrid(grid);
  depositTrailAtWorld(grid, 330, 400, 0.9);
  depositParticleLife(grid, 330, 400, 1.0, true);
  const [gx, gy] = sampleNutrientGradient(grid, 320, 400);
  assert.ok(gx > 0, `expected positive gx toward right nutrient cluster, got ${gx}`);
  assert.ok(Math.abs(gy) < Math.abs(gx), `expected horizontal dominance, got (${gx}, ${gy})`);
});

test('Atlas-Native models define valid 844-atlas rigs and inherit sourceTileIdx into genomes', () => {
  assert.deepEqual(MODELS, ['codex', 'reliquary', 'spore', 'automaton']);
  for (const id of MODELS) {
    const spec = ATLAS_MODEL_SPECS[id];
    assert.ok(spec, `missing spec for ${id}`);
    assert.equal(spec.parts.length, 16, `${id} should define 16 anatomical parts`);
    const boxes = buildAtlasPartBoxes(id, BASE_JOINTS);
    assert.equal(boxes.length, 16);
    for (const box of boxes) {
      assert.ok(box.tileIdx >= 0 && box.tileIdx < ATLAS_COUNT, `tile ${box.tileIdx} out of bounds`);
      assert.ok(box.w > 0 && box.h > 0 && box.area > 0, `${id}/${box.part} box must have positive area`);
    }
    const head = boxes.find((b) => b.part === 'head')!;
    const torso = boxes.find((b) => b.part === 'torso')!;
    assert.ok(head.cy < torso.cy, `${id} head should sit above torso`);
  }

  // Distinct head tiles distinguish each model visually
  const headTiles = new Set(MODELS.map((m) => ATLAS_MODEL_SPECS[m].parts.find((p) => p.part === 'head')!.tileIdx));
  assert.equal(headTiles.size, 4);

  // Genome seeding honors sourceTileIdx unless explicitly overridden by a user pin
  const st = createEvolutionState();
  const pools = buildAtlasPools(
    parseAtlasMeta([
      [14, 0.47, 0.72, 0.28, 'frame'],
      [604, 0.42, 0.96, 0.31, 'organic'],
      [4, 0.33, 1.0, 0.59, 'geometry'],
    ]),
  );
  const info = {
    hue: 180,
    sat: 0.7,
    med: 'ink' as const,
    t: 0.5,
    edge: true,
    fp: false,
    part: 'head',
    mix: 0,
    cool: -9,
    sourceTileIdx: 604,
  };
  const rng = createSeededRng(77);
  const gNative = seedGenomeForParticle(st, 1, info, {}, pools, rng);
  assert.equal(gNative.tileIdx, 604, 'should inherit model sourceTileIdx when slot unpinned');
  const gPinned = seedGenomeForParticle(st, 2, info, { head: 14 }, pools, rng);
  assert.equal(gPinned.tileIdx, 14, 'explicit user pin should override sourceTileIdx');
});


