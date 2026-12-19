import { useMemo, useState } from 'react';
import { Layers, RotateCcw } from 'lucide-react';
import {
  ATLAS_CATEGORIES,
  ATLAS_COLS,
  ATLAS_H,
  ATLAS_SRC,
  ATLAS_W,
  filterAtlasTiles,
  getTileRect,
} from '../glyphman/atlas';
import type {
  AtlasBindings,
  AtlasCategory,
  AtlasPartSlot,
  AtlasTileMeta,
  RenderMode,
} from '../glyphman/types';

interface AtlasPanelProps {
  tiles: AtlasTileMeta[];
  bindings: AtlasBindings;
  renderMode: RenderMode;
  onBindSlot: (slot: AtlasPartSlot, tileIdx: number) => void;
  onClearBindings: () => void;
  onSetRenderMode: (mode: RenderMode) => void;
}

const SLOTS: Array<{ slot: AtlasPartSlot; label: string }> = [
  { slot: 'head', label: 'Head' },
  { slot: 'torso', label: 'Torso' },
  { slot: 'limbs', label: 'Limbs' },
  { slot: 'spores', label: 'Spores' },
];

const RENDER_MODES: Array<{ id: RenderMode; label: string }> = [
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'masks', label: 'Masks' },
  { id: 'glyphs', label: 'Glyphs' },
];

export function AtlasPanel({
  tiles,
  bindings,
  renderMode,
  onBindSlot,
  onClearBindings,
  onSetRenderMode,
}: AtlasPanelProps) {
  const [category, setCategory] = useState<AtlasCategory>('all');
  const [selectedIdx, setSelectedIdx] = useState<number>(bindings.head ?? 14);

  const counts = useMemo(() => {
    const c: Record<AtlasCategory, number> = {
      all: tiles.length,
      geometry: 0,
      anatomy: 0,
      frame: 0,
      organic: 0,
    };
    for (const t of tiles) c[t.cat]++;
    return c;
  }, [tiles]);

  const visibleTiles = useMemo(() => filterAtlasTiles(tiles, category), [tiles, category]);

  const selectedTile = tiles[selectedIdx] ?? tiles[0];
  const selRect = getTileRect(selectedTile.idx);

  const boundSlotsForSelected = SLOTS.filter(({ slot }) => bindings[slot] === selectedTile.idx);

  // Tile display size in grid: 34px (scale 34/48 of 960x2304 sprite sheet)
  const tilePx = 34;
  const sheetW = (ATLAS_W * tilePx) / 48;
  const sheetH = (ATLAS_H * tilePx) / 48;

  // Large preview size: 120px (scale 120/48)
  const previewPx = 120;
  const pSheetW = (ATLAS_W * previewPx) / 48;
  const pSheetH = (ATLAS_H * previewPx) / 48;

  return (
    <section
      id="assets"
      aria-label="844-mask sprite atlas browser"
      className="overflow-x-hidden border-t border-[#8a6f2e88] bg-[#191713] px-4 py-6 sm:px-6"
    >
      <div className="mx-auto min-w-0 max-w-[1440px] space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#8a6f2e55] pb-3">
          <div className="min-w-0">
            <p className="inline-flex flex-wrap items-center gap-1.5 text-[10.5px] uppercase tracking-[0.18em] text-[#c8a24a]">
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>Mask Sprite Atlas · 960×2304 · {ATLAS_COLS}×43 Grid</span>
            </p>
            <h2 className="mt-1 font-[Georgia,serif] text-xl italic text-[#e8ddc5]">
              844 Silhouette Masks &amp; Live Part Bindings
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap gap-1" role="group" aria-label="Render mode">
              {RENDER_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="gm-btn"
                  aria-pressed={renderMode === m.id}
                  onClick={() => onSetRenderMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="gm-btn inline-flex items-center gap-1.5 text-[#d9cfb6]"
              onClick={onClearBindings}
              title="Revert all anatomical slots to auto category pools"
            >
              <RotateCcw className="h-3 w-3" />
              Auto pools
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Atlas categories">
            {ATLAS_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className="gm-btn"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
              >
                {c.label} · {counts[c.id]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-[#b5a990]">
            {SLOTS.map(({ slot, label }) => {
              const bIdx = bindings[slot];
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    if (typeof bIdx === 'number') setSelectedIdx(bIdx);
                  }}
                  className="rounded-[2px] border border-[#8a6f2e55] bg-[#221f19] px-2 py-1 hover:border-[#c8a24a88]"
                >
                  <span className="text-[#c8a24a]">{label}:</span>{' '}
                  <span className="tabular-nums text-[#e8ddc5]">
                    {typeof bIdx === 'number' ? `#${bIdx}` : 'auto'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Atlas Layout: Contact Sheet + Inspector */}
        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
          <div
            className="max-h-[360px] min-w-0 overflow-y-auto overflow-x-hidden border border-[#8a6f2e66] bg-[#0e0d0a] p-2"
            data-testid="atlas-grid"
          >
            <div className="flex flex-wrap gap-[3px]">
              {visibleTiles.map((tile) => {
                const { row, col } = getTileRect(tile.idx);
                const isSelected = tile.idx === selectedTile.idx;
                const isBound =
                  bindings.head === tile.idx ||
                  bindings.torso === tile.idx ||
                  bindings.limbs === tile.idx ||
                  bindings.spores === tile.idx;
                return (
                  <button
                    key={tile.idx}
                    type="button"
                    aria-label={`Mask tile ${tile.idx}, ${tile.cat}`}
                    title={`#${tile.idx} (r${row}, c${col}) · ${tile.cat} · ${Math.round(tile.density * 100)}% fill`}
                    onClick={() => setSelectedIdx(tile.idx)}
                    style={{
                      width: tilePx,
                      height: tilePx,
                      backgroundImage: `url(${ATLAS_SRC})`,
                      backgroundSize: `${sheetW}px ${sheetH}px`,
                      backgroundPosition: `-${col * tilePx}px -${row * tilePx}px`,
                    }}
                    className={`relative shrink-0 cursor-pointer border transition-colors ${
                      isSelected
                        ? 'z-10 border-[#c8a24a] ring-1 ring-[#c8a24a]'
                        : isBound
                          ? 'border-[#6eaa96]'
                          : 'border-[#2c271f] hover:border-[#8a6f2e]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Selected Tile Inspector */}
          <aside className="flex flex-col justify-between gap-3 border border-[#8a6f2e66] bg-[#221f19] p-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#c8a24a]">
                    Selected Mask
                  </div>
                  <div className="mt-0.5 text-lg font-semibold tabular-nums text-[#e8ddc5]">
                    #{selectedTile.idx}
                  </div>
                </div>
                <span className="rounded-[2px] border border-[#8a6f2e66] bg-[#302b21] px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-[#e8ddc5]">
                  {selectedTile.cat}
                </span>
              </div>

              <div className="flex items-center justify-center border border-[#8a6f2e55] bg-[#0e0d0a] py-4">
                <div
                  role="img"
                  aria-label={`Preview of mask tile ${selectedTile.idx}`}
                  style={{
                    width: previewPx,
                    height: previewPx,
                    backgroundImage: `url(${ATLAS_SRC})`,
                    backgroundSize: `${pSheetW}px ${pSheetH}px`,
                    backgroundPosition: `-${selRect.col * previewPx}px -${selRect.row * previewPx}px`,
                    imageRendering: 'pixelated',
                  }}
                />
              </div>

              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10.5px]">
                <div className="flex justify-between border-b border-[#8a6f2e33] pb-1">
                  <dt className="text-[#b5a990]">Grid</dt>
                  <dd className="tabular-nums text-[#e8ddc5]">
                    r{selRect.row} · c{selRect.col}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[#8a6f2e33] pb-1">
                  <dt className="text-[#b5a990]">Fill</dt>
                  <dd className="tabular-nums text-[#e8ddc5]">
                    {Math.round(selectedTile.density * 100)}%
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[#8a6f2e33] pb-1">
                  <dt className="text-[#b5a990]">Aspect</dt>
                  <dd className="tabular-nums text-[#e8ddc5]">{selectedTile.aspect}</dd>
                </div>
                <div className="flex justify-between border-b border-[#8a6f2e33] pb-1">
                  <dt className="text-[#b5a990]">Edge</dt>
                  <dd className="tabular-nums text-[#e8ddc5]">
                    {Math.round(selectedTile.edgeRatio * 100)}%
                  </dd>
                </div>
              </dl>

              {boundSlotsForSelected.length > 0 && (
                <div className="text-[10.5px] text-[#6eaa96]">
                  Bound to: {boundSlotsForSelected.map((s) => s.label).join(', ')}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-[#8a6f2e44] pt-3">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#b5a990]">
                Bind to living figure
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SLOTS.map(({ slot, label }) => {
                  const isActive = bindings[slot] === selectedTile.idx;
                  return (
                    <button
                      key={slot}
                      type="button"
                      className="gm-btn text-center"
                      aria-pressed={isActive}
                      onClick={() => onBindSlot(slot, selectedTile.idx)}
                    >
                      Bind {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
