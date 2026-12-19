import type { AtlasBindings, AtlasCategory, AtlasPartSlot, AtlasTileMeta } from './types';

export const ATLAS_SRC = '/assets/aistudio/image_7dc53d34.png';
export const ATLAS_W = 960;
export const ATLAS_H = 2304;
export const ATLAS_CELL = 48;
export const ATLAS_COLS = 20;
export const ATLAS_COUNT = 844;

export const DEFAULT_ATLAS_BINDINGS: AtlasBindings = {};

export const ATLAS_CATEGORIES: Array<{ id: AtlasCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'geometry', label: 'Geometry' },
  { id: 'anatomy', label: 'Anatomy' },
  { id: 'frame', label: 'Frame' },
  { id: 'organic', label: 'Organic' },
];

export type RawAtlasTuple = [number, number, number, number, Exclude<AtlasCategory, 'all'>];

export function parseAtlasMeta(raw: RawAtlasTuple[]): AtlasTileMeta[] {
  return raw.map(([idx, density, aspect, edgeRatio, cat]) => ({
    idx,
    density,
    aspect,
    edgeRatio,
    cat,
  }));
}

export function getTileRect(idx: number): {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  row: number;
  col: number;
} {
  const safe = Math.max(0, Math.min(ATLAS_COUNT - 1, idx | 0));
  const row = Math.floor(safe / ATLAS_COLS);
  const col = safe % ATLAS_COLS;
  return {
    sx: col * ATLAS_CELL,
    sy: row * ATLAS_CELL,
    sw: ATLAS_CELL,
    sh: ATLAS_CELL,
    row,
    col,
  };
}

export function filterAtlasTiles(
  tiles: AtlasTileMeta[],
  category: AtlasCategory,
): AtlasTileMeta[] {
  if (category === 'all') return tiles;
  return tiles.filter((t) => t.cat === category);
}

export function resolvePartSlot(part: string, isSpore: boolean): AtlasPartSlot {
  if (isSpore || part === 'child') return 'spores';
  if (/head|face|access/.test(part)) return 'head';
  if (/torso|neck|pelvis/.test(part)) return 'torso';
  return 'limbs';
}

export interface AtlasCategoryPools {
  geometry: number[];
  anatomy: number[];
  frame: number[];
  organic: number[];
}

export function buildAtlasPools(tiles: AtlasTileMeta[]): AtlasCategoryPools {
  const pools: AtlasCategoryPools = {
    geometry: [],
    anatomy: [],
    frame: [],
    organic: [],
  };
  for (const t of tiles) {
    pools[t.cat].push(t.idx);
  }
  return pools;
}

export function pickMaskTile(
  hash: number,
  part: string,
  isSpore: boolean,
  bindings: AtlasBindings,
  pools: AtlasCategoryPools,
): number {
  const slot = resolvePartSlot(part, isSpore);
  const pinned = bindings[slot];
  if (typeof pinned === 'number' && pinned >= 0 && pinned < ATLAS_COUNT) {
    return pinned;
  }
  const pool =
    slot === 'spores'
      ? pools.organic
      : slot === 'head'
        ? pools.frame
        : slot === 'torso'
          ? pools.geometry
          : pools.anatomy;
  if (!pool.length) return Math.abs(hash) % ATLAS_COUNT;
  return pool[Math.abs(hash) % pool.length];
}

/**
 * Browser-only sprite cache converting the white-on-black mask atlas into
 * transparent alpha sprites and caching tinted stamps for smooth 60fps drawing.
 */
export class AtlasStampCache {
  private image: HTMLImageElement | null = null;
  private ready = false;
  private alphaSprites = new Map<number, HTMLCanvasElement>();
  private tintedSprites = new Map<string, HTMLCanvasElement>();
  private loadingPromise: Promise<boolean> | null = null;

  isReady(): boolean {
    return this.ready;
  }

  load(): Promise<boolean> {
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = new Promise<boolean>((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.image = img;
        this.ready = true;
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = ATLAS_SRC;
    });
    return this.loadingPromise;
  }

  private getAlphaSprite(tileIdx: number): HTMLCanvasElement | null {
    if (!this.ready || !this.image) return null;
    const cached = this.alphaSprites.get(tileIdx);
    if (cached) return cached;

    const { sx, sy, sw, sh } = getTileRect(tileIdx);
    const size = 28;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(this.image, sx, sy, sw, sh, 0, 0, size, size);
    const imgData = ctx.getImageData(0, 0, size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      // Luminance becomes crisp alpha, RGB becomes pure white so source-in tints cleanly
      const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
      d[i + 3] = lum > 22 ? Math.min(255, Math.round(lum * 1.15)) : 0;
    }
    ctx.putImageData(imgData, 0, 0);

    if (this.alphaSprites.size > 320) {
      const firstKey = this.alphaSprites.keys().next().value;
      if (firstKey !== undefined) this.alphaSprites.delete(firstKey);
    }
    this.alphaSprites.set(tileIdx, c);
    return c;
  }

  getTintedStamp(tileIdx: number, color: string): HTMLCanvasElement | null {
    const key = `${tileIdx}|${color}`;
    const cached = this.tintedSprites.get(key);
    if (cached) return cached;

    const alpha = this.getAlphaSprite(tileIdx);
    if (!alpha) return null;

    const c = document.createElement('canvas');
    c.width = alpha.width;
    c.height = alpha.height;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(alpha, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalCompositeOperation = 'source-over';

    if (this.tintedSprites.size > 600) {
      const firstKey = this.tintedSprites.keys().next().value;
      if (firstKey !== undefined) this.tintedSprites.delete(firstKey);
    }
    this.tintedSprites.set(key, c);
    return c;
  }
}
