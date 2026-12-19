import { ENGINE_WORLD_H, ENGINE_WORLD_W } from './constants';
import type { GolPatternId, GolRuleId, GolRuleSpec } from './types';

export const GOL_COLS = 64;
export const GOL_ROWS = 80;

export const GOL_RULES: GolRuleSpec[] = [
  {
    id: 'conway',
    name: 'Conway',
    notation: 'B3/S23',
    birth: [3],
    survive: [2, 3],
    description: 'Balanced gliders, oscillators & stable colonies',
  },
  {
    id: 'highlife',
    name: 'HighLife',
    notation: 'B36/S23',
    birth: [3, 6],
    survive: [2, 3],
    description: 'Self-replicating patterns & expanding waves',
  },
  {
    id: 'coral',
    name: 'EvoCoral',
    notation: 'B357/S238',
    birth: [3, 5, 7],
    survive: [2, 3, 8],
    description: 'Slow organic coral & biofilm reefs',
  },
  {
    id: 'seeds',
    name: 'Seeds',
    notation: 'B2/S',
    birth: [2],
    survive: [],
    description: 'Volatile ephemeral sparks & radial blooms',
  },
];

export const GOL_RULE_MAP: Record<GolRuleId, GolRuleSpec> = {
  conway: GOL_RULES[0],
  highlife: GOL_RULES[1],
  coral: GOL_RULES[2],
  seeds: GOL_RULES[3],
};

export const GOL_PATTERNS: Array<{ id: GolPatternId; label: string }> = [
  { id: 'r-pentomino', label: 'R-Pentomino' },
  { id: 'glider', label: 'Glider Squad' },
  { id: 'replicator', label: 'Replicator' },
  { id: 'pulsar', label: 'Pulsar' },
  { id: 'soup', label: 'Random Soup' },
];

export interface LifeGrid {
  cols: number;
  rows: number;
  cells: Uint8Array;
  next: Uint8Array;
  nutrient: Float32Array;
  trails: Float32Array;
  trailsNext: Float32Array;
  age: Uint8Array;
  generation: number;
  aliveCount: number;
  lastBirths: number;
  lastDeaths: number;
}

export function createLifeGrid(cols = GOL_COLS, rows = GOL_ROWS): LifeGrid {
  const size = cols * rows;
  return {
    cols,
    rows,
    cells: new Uint8Array(size),
    next: new Uint8Array(size),
    nutrient: new Float32Array(size),
    trails: new Float32Array(size),
    trailsNext: new Float32Array(size),
    age: new Uint8Array(size),
    generation: 0,
    aliveCount: 0,
    lastBirths: 0,
    lastDeaths: 0,
  };
}

export function clearLifeGrid(grid: LifeGrid): void {
  grid.cells.fill(0);
  grid.next.fill(0);
  grid.nutrient.fill(0);
  grid.trails.fill(0);
  grid.trailsNext.fill(0);
  grid.age.fill(0);
  grid.generation = 0;
  grid.aliveCount = 0;
  grid.lastBirths = 0;
  grid.lastDeaths = 0;
}

function setCell(grid: LifeGrid, cx: number, cy: number, alive = 1, nutr = 1): void {
  const x = ((cx % grid.cols) + grid.cols) % grid.cols;
  const y = ((cy % grid.rows) + grid.rows) % grid.rows;
  const idx = y * grid.cols + x;
  grid.cells[idx] = alive;
  if (alive) {
    grid.age[idx] = Math.max(grid.age[idx], 1);
    grid.nutrient[idx] = Math.min(1, Math.max(grid.nutrient[idx], nutr));
  }
}

export function seedLifePattern(
  grid: LifeGrid,
  pattern: GolPatternId,
  centerX?: number,
  centerY?: number,
  rng: () => number = Math.random,
): number {
  const ox = centerX ?? (grid.cols >> 1);
  const oy = centerY ?? (grid.rows >> 1);

  const stamp = (pts: Array<[number, number]>, dx = 0, dy = 0) => {
    for (const [px, py] of pts) setCell(grid, ox + dx + px, oy + dy + py, 1, 1);
  };

  if (pattern === 'r-pentomino') {
    stamp([
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ]);
  } else if (pattern === 'glider') {
    const g: Array<[number, number]> = [
      [1, 0],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ];
    stamp(g, -14, -14);
    stamp(g, 10, -10);
    stamp(g, -10, 12);
    stamp(g, 12, 14);
  } else if (pattern === 'replicator') {
    // HighLife classic 12-cell replicator
    stamp([
      [2, 0],
      [3, 0],
      [4, 0],
      [1, 1],
      [4, 1],
      [0, 2],
      [4, 2],
      [0, 3],
      [3, 3],
      [0, 4],
      [1, 4],
      [2, 4],
    ]);
  } else if (pattern === 'pulsar') {
    const octant: Array<[number, number]> = [
      [2, 1],
      [3, 1],
      [4, 1],
      [1, 2],
      [1, 3],
      [1, 4],
      [6, 2],
      [6, 3],
      [6, 4],
      [2, 6],
      [3, 6],
      [4, 6],
    ];
    const all: Array<[number, number]> = [];
    for (const [x, y] of octant) {
      all.push([x, y], [-x, y], [x, -y], [-x, -y]);
    }
    stamp(all);
  } else {
    // Random soup concentrated near the middle of the sheet
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const dx = (x - ox) / (grid.cols * 0.42);
        const dy = (y - oy) / (grid.rows * 0.4);
        if (dx * dx + dy * dy <= 1 && rng() < 0.28) {
          setCell(grid, x, y, 1, 0.8);
        }
      }
    }
  }

  grid.aliveCount = countAliveCells(grid);
  return grid.aliveCount;
}

export function stepLifeGrid(grid: LifeGrid, ruleId: GolRuleId): {
  alive: number;
  births: number;
  deaths: number;
} {
  const rule = GOL_RULE_MAP[ruleId];
  const birthMask = new Uint8Array(9);
  const surviveMask = new Uint8Array(9);
  for (const b of rule.birth) if (b >= 0 && b <= 8) birthMask[b] = 1;
  for (const s of rule.survive) if (s >= 0 && s <= 8) surviveMask[s] = 1;

  const { cols, rows, cells, next, age, nutrient } = grid;
  let alive = 0;
  let births = 0;
  let deaths = 0;

  for (let y = 0; y < rows; y++) {
    const yUp = (y === 0 ? rows - 1 : y - 1) * cols;
    const yMid = y * cols;
    const yDn = (y === rows - 1 ? 0 : y + 1) * cols;

    for (let x = 0; x < cols; x++) {
      const xL = x === 0 ? cols - 1 : x - 1;
      const xR = x === cols - 1 ? 0 : x + 1;
      const n =
        cells[yUp + xL] +
        cells[yUp + x] +
        cells[yUp + xR] +
        cells[yMid + xL] +
        cells[yMid + xR] +
        cells[yDn + xL] +
        cells[yDn + x] +
        cells[yDn + xR];

      const idx = yMid + x;
      const cur = cells[idx];
      const willLive = cur ? surviveMask[n] : birthMask[n];
      next[idx] = willLive;

      if (willLive) {
        alive++;
        if (!cur) {
          births++;
          age[idx] = 1;
          nutrient[idx] = Math.min(1, nutrient[idx] + 0.55);
        } else {
          age[idx] = age[idx] < 255 ? age[idx] + 1 : 255;
          nutrient[idx] = Math.min(1, nutrient[idx] + 0.08);
        }
      } else {
        if (cur) {
          deaths++;
          // Dying cells leave rich decaying nutrient behind for artificial-life foraging
          nutrient[idx] = Math.min(1, nutrient[idx] + 0.35);
        } else {
          nutrient[idx] = Math.max(0, nutrient[idx] - 0.025);
        }
        age[idx] = 0;
      }
    }
  }

  // Diffuse and decay Physarum-style pheromone trails smoothly across neighbors
  const { trails, trailsNext } = grid;
  for (let y = 0; y < rows; y++) {
    const yUp = (y === 0 ? rows - 1 : y - 1) * cols;
    const yMid = y * cols;
    const yDn = (y === rows - 1 ? 0 : y + 1) * cols;
    for (let x = 0; x < cols; x++) {
      const xL = x === 0 ? cols - 1 : x - 1;
      const xR = x === cols - 1 ? 0 : x + 1;
      const idx = yMid + x;
      const avg =
        (trails[idx] * 4 +
          trails[yUp + x] +
          trails[yDn + x] +
          trails[yMid + xL] +
          trails[yMid + xR]) *
        0.125;
      trailsNext[idx] = Math.max(0, Math.min(1, avg * 0.91 + (next[idx] ? 0.14 : 0)));
    }
  }
  grid.trails.set(trailsNext);

  grid.cells.set(next);
  grid.generation++;
  grid.aliveCount = alive;
  grid.lastBirths = births;
  grid.lastDeaths = deaths;
  return { alive, births, deaths };
}

export function countAliveCells(grid: LifeGrid): number {
  let total = 0;
  for (let i = 0; i < grid.cells.length; i++) total += grid.cells[i];
  return total;
}

export function worldToGrid(wx: number, wy: number, grid: LifeGrid): [number, number] {
  const gx = Math.floor((wx / ENGINE_WORLD_W) * grid.cols);
  const gy = Math.floor((wy / ENGINE_WORLD_H) * grid.rows);
  return [
    Math.max(0, Math.min(grid.cols - 1, gx)),
    Math.max(0, Math.min(grid.rows - 1, gy)),
  ];
}

export function depositParticleLife(
  grid: LifeGrid,
  wx: number,
  wy: number,
  energy: number,
  dividing: boolean,
): void {
  const [gx, gy] = worldToGrid(wx, wy, grid);
  const idx = gy * grid.cols + gx;
  grid.nutrient[idx] = Math.min(1, grid.nutrient[idx] + (dividing ? 0.45 : 0.14));
  if (dividing || energy > 1.7) {
    if (!grid.cells[idx]) {
      grid.cells[idx] = 1;
      grid.age[idx] = 1;
      grid.aliveCount++;
    }
  }
}

export function sampleNutrientAtWorld(grid: LifeGrid, wx: number, wy: number): number {
  const [gx, gy] = worldToGrid(wx, wy, grid);
  const idx = gy * grid.cols + gx;
  return grid.cells[idx] ? Math.max(0.75, grid.nutrient[idx]) : grid.nutrient[idx];
}

export function depositTrailAtWorld(
  grid: LifeGrid,
  wx: number,
  wy: number,
  amount = 0.22,
): void {
  const [gx, gy] = worldToGrid(wx, wy, grid);
  const idx = gy * grid.cols + gx;
  grid.trails[idx] = Math.min(1, grid.trails[idx] + amount);
}

/**
 * Returns a normalized chemotaxis gradient vector [gx, gy] pointing toward
 * nearby higher-nutrient / living Game of Life cells.
 */
export function sampleNutrientGradient(
  grid: LifeGrid,
  wx: number,
  wy: number,
): [number, number] {
  const [gx, gy] = worldToGrid(wx, wy, grid);
  const { cols, rows, nutrient, cells, trails } = grid;
  const valAt = (x: number, y: number): number => {
    const cx = Math.max(0, Math.min(cols - 1, x));
    const cy = Math.max(0, Math.min(rows - 1, y));
    const i = cy * cols + cx;
    return nutrient[i] + (cells[i] ? 0.85 : 0) + trails[i] * 0.3;
  };
  const dx = valAt(gx + 1, gy) - valAt(gx - 1, gy) + (valAt(gx + 2, gy) - valAt(gx - 2, gy)) * 0.5;
  const dy = valAt(gx, gy + 1) - valAt(gx, gy - 1) + (valAt(gx, gy + 2) - valAt(gx, gy - 2)) * 0.5;
  const len = Math.hypot(dx, dy);
  if (len < 0.04) return [0, 0];
  return [dx / len, dy / len];
}

export function drawLifeGridOverlay(
  cx: CanvasRenderingContext2D,
  grid: LifeGrid,
  ox: number,
  oy: number,
  sc: number,
  visible: boolean,
  timeSec = 0,
): void {
  if (!visible) return;
  const cw = (ENGINE_WORLD_W / grid.cols) * sc;
  const ch = (ENGINE_WORLD_H / grid.rows) * sc;
  const baseR = Math.max(cw, ch) * 0.62;
  const pulse = 0.92 + 0.08 * Math.sin(timeSec * 2.1);
  const { cols, rows, cells, age, nutrient, trails } = grid;

  for (let y = 0; y < rows; y++) {
    const rowOff = y * cols;
    const cy = oy + (y + 0.5) * ch;
    for (let x = 0; x < cols; x++) {
      const idx = rowOff + x;
      const alive = cells[idx];
      const nut = nutrient[idx];
      const tr = trails[idx];
      if (!alive && nut < 0.16 && tr < 0.14) continue;

      const px = ox + (x + 0.5) * cw;

      // Physarum-inspired warm capillary wash connecting feeding colonies
      if (!alive && tr >= 0.14) {
        cx.fillStyle = `rgba(182,132,48,${Math.min(0.18, tr * 0.22).toFixed(3)})`;
        cx.beginPath();
        cx.arc(px, cy, baseR * (0.68 + tr * 0.42), 0, 6.283);
        cx.fill();
      }

      if (alive) {
        const maturity = Math.min(1, age[idx] / 14);
        const r = baseR * (0.95 + maturity * 0.25) * pulse;

        // Newborn cells shimmer emerald-teal; mature colonies glow sunlit amber-gold
        if (age[idx] <= 2) {
          cx.fillStyle = 'rgba(20,174,148,0.28)';
          cx.beginPath();
          cx.arc(px, cy, r * 1.18, 0, 6.283);
          cx.fill();
          cx.fillStyle = 'rgba(28,205,172,0.52)';
          cx.beginPath();
          cx.arc(px, cy, r * 0.56, 0, 6.283);
          cx.fill();
        } else {
          const red = Math.round(28 + maturity * 194);
          const green = Math.round(166 - maturity * 18);
          const blue = Math.round(142 - maturity * 104);
          cx.fillStyle = `rgba(${red},${green},${blue},${(0.16 + maturity * 0.14).toFixed(3)})`;
          cx.beginPath();
          cx.arc(px, cy, r * 1.15, 0, 6.283);
          cx.fill();
          cx.fillStyle = `rgba(${red},${green},${blue},${(0.32 + maturity * 0.20).toFixed(3)})`;
          cx.beginPath();
          cx.arc(px, cy, r * 0.52, 0, 6.283);
          cx.fill();
        }
      } else if (nut >= 0.16) {
        cx.fillStyle = `rgba(38,148,136,${(nut * 0.11).toFixed(3)})`;
        cx.beginPath();
        cx.arc(px, cy, baseR * (0.55 + nut * 0.35), 0, 6.283);
        cx.fill();
      }
    }
  }
}
