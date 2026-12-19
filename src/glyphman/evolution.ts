import { MAX_CHILDREN, MEDIUM_ORDER } from './constants';
import type { AtlasCategoryPools } from './atlas';
import { pickMaskTile, resolvePartSlot } from './atlas';
import type {
  AtlasBindings,
  EvolutionClade,
  Genome,
  MediumId,
  ParticleInfo,
} from './types';

export interface EvolutionState {
  genomes: Map<number, Genome>;
  nextLineageId: number;
  mutations: number;
  deaths: number;
  evoBirths: number;
  maxGeneration: number;
}

export function createEvolutionState(): EvolutionState {
  return {
    genomes: new Map<number, Genome>(),
    nextLineageId: 1,
    mutations: 0,
    deaths: 0,
    evoBirths: 0,
    maxGeneration: 0,
  };
}

export function resetEvolutionState(st: EvolutionState): void {
  st.genomes.clear();
  st.nextLineageId = 1;
  st.mutations = 0;
  st.deaths = 0;
  st.evoBirths = 0;
  st.maxGeneration = 0;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function seedGenomeForParticle(
  st: EvolutionState,
  id: number,
  info: ParticleInfo,
  bindings: AtlasBindings,
  pools: AtlasCategoryPools,
  rng: () => number,
): Genome {
  const hash = Math.imul(id + 1, 2654435761) >>> 0;
  const slot = resolvePartSlot(info.part, false);
  const pinned = bindings[slot];
  const tileIdx =
    typeof pinned === 'number' && pinned >= 0
      ? pinned
      : typeof info.sourceTileIdx === 'number' && info.sourceTileIdx >= 0
        ? info.sourceTileIdx
        : pickMaskTile(hash, info.part, false, bindings, pools);
  const lineageId = st.nextLineageId++;
  const genome: Genome = {
    id,
    lineageId,
    parentId: null,
    generation: 0,
    tileIdx,
    hue: info.hue,
    med: info.med,
    metabolism: 0.65 + rng() * 0.7,
    chemotaxis: (rng() - 0.35) * 1.4,
    reproThreshold: 1.45 + rng() * 0.55,
    mutRate: 0.06 + rng() * 0.1,
    energy: 1.1 + rng() * 0.8,
    fitness: 0.5,
    age: 0,
  };
  st.genomes.set(id, genome);
  return genome;
}

function mutateTileMorphology(
  currentTile: number,
  pools: AtlasCategoryPools,
  part: string,
  rng: () => number,
): number {
  // 75% stay inside the morphological neighborhood; 25% leap to another category (macro-mutation!)
  const slot = resolvePartSlot(part, false);
  const homePool =
    slot === 'head'
      ? pools.frame
      : slot === 'torso'
        ? pools.geometry
        : slot === 'spores'
          ? pools.organic
          : pools.anatomy;
  const allPools = [pools.geometry, pools.anatomy, pools.frame, pools.organic].filter(
    (p) => p.length > 0,
  );
  if (rng() < 0.75 && homePool.length > 0) {
    const pos = homePool.indexOf(currentTile);
    if (pos >= 0) {
      const step = Math.round((rng() - 0.5) * 8) || 1;
      const nextPos = ((pos + step) % homePool.length + homePool.length) % homePool.length;
      return homePool[nextPos];
    }
    return homePool[(rng() * homePool.length) | 0];
  }
  const jumpPool = allPools[(rng() * allPools.length) | 0];
  return jumpPool ? jumpPool[(rng() * jumpPool.length) | 0] : currentTile;
}

export function crossoverAndMutate(
  st: EvolutionState,
  childId: number,
  parentA: Genome,
  parentB: Genome | null,
  globalMutRate: number,
  pools: AtlasCategoryPools,
  part: string,
  rng: () => number,
): Genome {
  const b = parentB ?? parentA;
  const mutP = clamp((parentA.mutRate + b.mutRate) * 0.5 * 0.5 + globalMutRate * 0.5, 0.01, 0.6);
  const inheritedFromA = rng() < 0.5;
  const generation = Math.max(parentA.generation, b.generation) + 1;

  let hue = (inheritedFromA ? parentA.hue : b.hue) + (rng() - 0.5) * 14;
  let med: MediumId = inheritedFromA ? parentA.med : b.med;
  let tileIdx = inheritedFromA ? parentA.tileIdx : b.tileIdx;
  let metabolism = (parentA.metabolism + b.metabolism) * 0.5;
  let chemotaxis = (parentA.chemotaxis + b.chemotaxis) * 0.5;
  let reproThreshold = (parentA.reproThreshold + b.reproThreshold) * 0.5;
  let mutRate = (parentA.mutRate + b.mutRate) * 0.5;
  let mutated = false;

  if (rng() < mutP) {
    tileIdx = mutateTileMorphology(tileIdx, pools, part, rng);
    mutated = true;
  }
  if (rng() < mutP) {
    hue += (rng() - 0.5) * 70;
    mutated = true;
  }
  if (rng() < mutP * 0.45) {
    med = MEDIUM_ORDER[(rng() * MEDIUM_ORDER.length) | 0];
    mutated = true;
  }
  if (rng() < mutP) {
    metabolism = clamp(metabolism + (rng() - 0.5) * 0.28, 0.35, 1.85);
    chemotaxis = clamp(chemotaxis + (rng() - 0.5) * 0.35, -1, 1);
    reproThreshold = clamp(reproThreshold + (rng() - 0.5) * 0.22, 0.85, 2.5);
    mutRate = clamp(mutRate + (rng() - 0.5) * 0.04, 0.02, 0.35);
    mutated = true;
  }

  hue = ((hue % 360) + 360) % 360;
  if (mutated) st.mutations++;
  st.evoBirths++;
  if (generation > st.maxGeneration) st.maxGeneration = generation;

  const child: Genome = {
    id: childId,
    lineageId: inheritedFromA ? parentA.lineageId : b.lineageId,
    parentId: parentA.id,
    generation,
    tileIdx,
    hue,
    med,
    metabolism,
    chemotaxis,
    reproThreshold,
    mutRate,
    energy: clamp((parentA.energy + b.energy) * 0.42, 0.8, 1.8),
    fitness: 0.5,
    age: 0,
  };
  st.genomes.set(childId, child);
  return child;
}

export function triggerMutationWave(
  st: EvolutionState,
  pools: AtlasCategoryPools,
  intensity = 0.45,
  rng: () => number = Math.random,
): number {
  let changed = 0;
  for (const g of st.genomes.values()) {
    if (rng() < intensity) {
      g.tileIdx = mutateTileMorphology(g.tileIdx, pools, 'limbs', rng);
      g.hue = (g.hue + (rng() - 0.5) * 110 + 360) % 360;
      g.metabolism = clamp(g.metabolism + (rng() - 0.5) * 0.25, 0.35, 1.85);
      g.chemotaxis = clamp(g.chemotaxis + (rng() - 0.5) * 0.4, -1, 1);
      g.generation++;
      if (g.generation > st.maxGeneration) st.maxGeneration = g.generation;
      st.mutations++;
      changed++;
    }
  }
  return changed;
}

export function computeFitness(
  g: Genome,
  nutrient: number,
  degree: number,
  inQuorum: boolean,
): number {
  const bondBonus = Math.min(0.45, degree * 0.11);
  const nutBonus = nutrient * 0.65;
  const quorumBonus = inQuorum ? 0.25 : 0;
  const longevity = Math.min(0.3, g.age * 0.01);
  const cost = g.metabolism * 0.22;
  return clamp(0.2 + bondBonus + nutBonus + quorumBonus + longevity - cost, 0.05, 2.0);
}

export interface EvolutionStepCallbacks {
  sampleNutrient: (wx: number, wy: number) => number;
  spawnChild: (
    parent: Genome,
    wx: number,
    wy: number,
    k: number,
    rng: () => number,
  ) => number;
  killOrganism: (id: number) => void;
  rng?: () => number;
}

export interface EvolutionStepSummary {
  genMax: number;
  genAvg: number;
  speciesCount: number;
  meanFitness: number;
  births: number;
  deaths: number;
}

export function stepEvolutionTick(
  st: EvolutionState,
  buf: Float32Array,
  n: number,
  infoMap: Map<number, ParticleInfo>,
  dt: number,
  selectionPressure: number,
  globalMutRate: number,
  pools: AtlasCategoryPools,
  childrenIds: number[],
  cb: EvolutionStepCallbacks,
): EvolutionStepSummary {
  const rng = cb.rng ?? Math.random;
  let births = 0;
  let deaths = 0;
  let genSum = 0;
  let genMax = st.maxGeneration;
  let fitSum = 0;
  let counted = 0;
  const speciesSet = new Set<number>();

  // Track weak child candidates for natural selection culling if over carrying capacity
  let weakestChild: { id: number; fitness: number } | null = null;

  for (let i = 0; i < n; i++) {
    const o = i * 8;
    const wx = buf[o];
    const wy = buf[o + 1];
    const k = buf[o + 2] | 0;
    const deg = buf[o + 4];
    const id = buf[o + 7] | 0;

    let g = st.genomes.get(id);
    const inf = infoMap.get(id);
    if (!g) {
      if (!inf) continue;
      g = seedGenomeForParticle(st, id, inf, {}, pools, rng);
    }

    const nut = cb.sampleNutrient(wx, wy);
    const inQuorum = deg >= 2;
    g.age += dt;
    // Energy balance: GoL nutrients feed the organism; metabolism burns energy
    g.energy = clamp(
      g.energy + (nut * 0.52 + (inQuorum ? 0.1 : 0) - g.metabolism * (0.28 + selectionPressure * 0.16)) * dt,
      0.05,
      2.6,
    );
    g.fitness = computeFitness(g, nut, deg, inQuorum);

    // Express genome hue/medium onto particle visuals smoothly
    if (inf && !inf.fp && inf.child) {
      inf.hue = g.hue;
      inf.med = g.med;
    }

    genSum += g.generation;
    if (g.generation > genMax) genMax = g.generation;
    fitSum += g.fitness;
    speciesSet.add(g.tileIdx);
    counted++;

    // Reproductive replication when energy exceeds heritable threshold
    if (
      g.energy >= g.reproThreshold &&
      childrenIds.length < MAX_CHILDREN &&
      births < 2 &&
      rng() < 0.045 * (0.5 + g.fitness)
    ) {
      const childId = cb.spawnChild(g, wx, wy, k, rng);
      if (childId >= 0) {
        const childGenome = crossoverAndMutate(
          st,
          childId,
          g,
          null,
          globalMutRate,
          pools,
          inf?.part ?? 'limbs',
          rng,
        );
        infoMap.set(childId, {
          hue: childGenome.hue,
          sat: 0.78,
          med: childGenome.med,
          t: 0.5,
          edge: false,
          fp: false,
          part: 'child',
          mix: 0,
          cool: 0,
          child: true,
        });
        childrenIds.push(childId);
        g.energy *= 0.55;
        births++;
      }
    }

    if (inf?.child && (!weakestChild || g.fitness < weakestChild.fitness)) {
      weakestChild = { id, fitness: g.fitness };
    }
  }

  // Natural selection: cull lowest-fitness offspring under selection pressure when crowded or starving
  if (
    weakestChild &&
    (childrenIds.length >= MAX_CHILDREN * 0.88 ||
      (childrenIds.length > 10 && weakestChild.fitness < 0.28 + selectionPressure * 0.16))
  ) {
    const idx = childrenIds.indexOf(weakestChild.id);
    if (idx >= 0) childrenIds.splice(idx, 1);
    st.genomes.delete(weakestChild.id);
    infoMap.delete(weakestChild.id);
    cb.killOrganism(weakestChild.id);
    st.deaths++;
    deaths++;
  }

  st.maxGeneration = genMax;
  return {
    genMax,
    genAvg: counted ? genSum / counted : 0,
    speciesCount: speciesSet.size,
    meanFitness: counted ? fitSum / counted : 0,
    births,
    deaths,
  };
}

export function computeTopClades(st: EvolutionState, limit = 5): EvolutionClade[] {
  const buckets = new Map<
    number,
    {
      count: number;
      genSum: number;
      fitSum: number;
      hueSum: number;
      medCounts: Record<MediumId, number>;
      tileCounts: Map<number, number>;
    }
  >();

  for (const g of st.genomes.values()) {
    let b = buckets.get(g.lineageId);
    if (!b) {
      b = {
        count: 0,
        genSum: 0,
        fitSum: 0,
        hueSum: 0,
        medCounts: {
          watercolor: 0,
          gouache: 0,
          ink: 0,
          oil: 0,
          alcohol: 0,
          graphite: 0,
        },
        tileCounts: new Map<number, number>(),
      };
      buckets.set(g.lineageId, b);
    }
    b.count++;
    b.genSum += g.generation;
    b.fitSum += g.fitness;
    b.hueSum += g.hue;
    b.medCounts[g.med]++;
    b.tileCounts.set(g.tileIdx, (b.tileCounts.get(g.tileIdx) ?? 0) + 1);
  }

  const clades: EvolutionClade[] = [];
  for (const [lineageId, b] of buckets.entries()) {
    let dominantMed: MediumId = 'ink';
    let bestMed = -1;
    for (const m of MEDIUM_ORDER) {
      if (b.medCounts[m] > bestMed) {
        bestMed = b.medCounts[m];
        dominantMed = m;
      }
    }
    let signatureTile = 0;
    let bestTile = -1;
    for (const [t, c] of b.tileCounts.entries()) {
      if (c > bestTile) {
        bestTile = c;
        signatureTile = t;
      }
    }
    clades.push({
      lineageId,
      signatureTile,
      count: b.count,
      avgGen: b.genSum / b.count,
      meanFitness: b.fitSum / b.count,
      dominantMed,
      avgHue: (b.hueSum / b.count) % 360,
    });
  }

  clades.sort((a, b) => b.count - a.count || b.meanFitness - a.meanFitness);
  return clades.slice(0, limit);
}
