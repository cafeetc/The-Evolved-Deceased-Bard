import { Dna, Sparkles, Sprout, Trash2 } from 'lucide-react';
import { ATLAS_H, ATLAS_SRC, ATLAS_W, getTileRect } from '../glyphman/atlas';
import { GOL_PATTERNS, GOL_RULES } from '../glyphman/lifeEngine';
import type {
  AtlasPartSlot,
  EvolutionClade,
  EvolutionConfig,
  GolPatternId,
  GolRuleId,
} from '../glyphman/types';

interface EvolutionPanelProps {
  config: EvolutionConfig;
  clades: EvolutionClade[];
  genMax: number;
  genAvg: number;
  speciesCount: number;
  meanFitness: number;
  golAlive: number;
  mutations: number;
  deaths: number;
  onUpdateConfig: (patch: Partial<EvolutionConfig>) => void;
  onSeedPattern: (pattern: GolPatternId) => void;
  onClearGol: () => void;
  onMutationWave: () => void;
  onBindCladeMask: (slot: AtlasPartSlot, tileIdx: number) => void;
}

export function EvolutionPanel({
  config,
  clades,
  genMax,
  genAvg,
  speciesCount,
  meanFitness,
  golAlive,
  mutations,
  deaths,
  onUpdateConfig,
  onSeedPattern,
  onClearGol,
  onMutationWave,
  onBindCladeMask,
}: EvolutionPanelProps) {
  const thumbPx = 44;
  const sheetW = (ATLAS_W * thumbPx) / 48;
  const sheetH = (ATLAS_H * thumbPx) / 48;

  const activeRule = GOL_RULES.find((r) => r.id === config.golRule) ?? GOL_RULES[0];

  return (
    <section
      id="evolution"
      aria-label="Artificial Life and Game of Life evolution console"
      className="overflow-x-hidden border-t border-[#8a6f2e88] bg-[#1e1b16] px-4 py-6 sm:px-6"
    >
      <div className="mx-auto min-w-0 max-w-[1440px] space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#8a6f2e55] pb-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.18em] text-[#c8a24a]">
              <Dna className="h-3.5 w-3.5 shrink-0" />
              <span>Artificial Life · Game of Life · Life Engine</span>
            </p>
            <h2 className="mt-1 font-[Georgia,serif] text-xl italic text-[#e8ddc5]">
              Evolutionary Substrate &amp; Living Lineages
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="gm-btn"
              aria-pressed={config.enabled}
              onClick={() => onUpdateConfig({ enabled: !config.enabled })}
            >
              Evolution · {config.enabled ? 'on' : 'off'}
            </button>
            <button
              type="button"
              className="gm-btn"
              aria-pressed={config.golEnabled}
              onClick={() => onUpdateConfig({ golEnabled: !config.golEnabled })}
            >
              GoL · {config.golEnabled ? 'running' : 'paused'}
            </button>
            <button
              type="button"
              className="gm-btn"
              aria-pressed={config.golVisible}
              onClick={() => onUpdateConfig({ golVisible: !config.golVisible })}
            >
              Overlay · {config.golVisible ? 'shown' : 'hidden'}
            </button>
            <button
              type="button"
              className="gm-btn inline-flex items-center gap-1.5 border-[#c8a24a88] text-[#c8a24a]"
              onClick={onMutationWave}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Mutation wave
            </button>
          </div>
        </div>

        {/* Readout Strip */}
        <div className="grid grid-cols-2 gap-px border border-[#8a6f2e55] bg-[#8a6f2e44] sm:grid-cols-3 lg:grid-cols-7">
          {[
            { label: 'Max Gen', val: genMax },
            { label: 'Mean Gen', val: genAvg.toFixed(1) },
            { label: 'Species Masks', val: speciesCount },
            { label: 'Mean Fitness', val: meanFitness.toFixed(2) },
            { label: 'GoL Alive', val: golAlive },
            { label: 'Mutations', val: mutations },
            { label: 'Selection Deaths', val: deaths },
          ].map((s) => (
            <div key={s.label} className="bg-[#242019] px-3 py-2">
              <div className="text-[9.5px] uppercase tracking-[0.12em] text-[#b5a990]">{s.label}</div>
              <div className="mt-0.5 text-[15px] font-semibold tabular-nums text-[#e8ddc5]">
                {s.val}
              </div>
            </div>
          ))}
        </div>

        {/* Controls Grid: GoL Rules + Selection/Mutation Sliders */}
        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3 border border-[#8a6f2e66] bg-[#221f19] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
                Cellular Automaton Rule Set
              </h3>
              <span className="text-[10.5px] text-[#b5a990]">{activeRule.description}</span>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Game of Life rules">
              {GOL_RULES.map((rule) => (
                <button
                  key={rule.id}
                  type="button"
                  className="gm-btn"
                  aria-pressed={config.golRule === rule.id}
                  onClick={() => onUpdateConfig({ golRule: rule.id as GolRuleId })}
                >
                  {rule.name} ({rule.notation})
                </button>
              ))}
            </div>

            <div className="border-t border-[#8a6f2e44] pt-3">
              <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#b5a990]">
                <span className="inline-flex items-center gap-1">
                  <Sprout className="h-3 w-3 text-[#6eaa96]" />
                  Seed Life Pattern
                </span>
                <button
                  type="button"
                  onClick={onClearGol}
                  className="inline-flex cursor-pointer items-center gap-1 text-[#c16c52] hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear grid
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GOL_PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    className="gm-btn"
                    onClick={() => onSeedPattern(pat.id)}
                  >
                    + {pat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 border border-[#8a6f2e66] bg-[#221f19] p-4">
            <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
              Evolutionary Pressure Controls
            </h3>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#d9cfb6]">Mutation Rate</span>
                <span className="tabular-nums text-[#c8a24a]">
                  {Math.round(config.mutationRate * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.02}
                max={0.45}
                step={0.01}
                value={config.mutationRate}
                onChange={(e) => onUpdateConfig({ mutationRate: parseFloat(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-[#c8a24a]"
              />
              <p className="text-[10px] text-[#a89d86]">
                Controls morphological mask drift, hue shifts, medium jumps &amp; metabolic variation.
              </p>
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#d9cfb6]">Selection Pressure</span>
                <span className="tabular-nums text-[#c8a24a]">
                  {Math.round(config.selectionPressure * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={config.selectionPressure}
                onChange={(e) => onUpdateConfig({ selectionPressure: parseFloat(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-[#c8a24a]"
              />
              <p className="text-[10px] text-[#a89d86]">
                Organisms foraging on living GoL cells replicate faster; weak clades are culled under pressure.
              </p>
            </label>
          </div>
        </div>

        {/* Dominant Evolutionary Clades */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
              Top Thriving Lineages (Live Clades)
            </h3>
            <span className="text-[10px] text-[#b5a990]">
              Each clade evolves its own silhouette mask, pigment hue &amp; metabolic efficiency
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {clades.length === 0 ? (
              <div className="col-span-full border border-[#8a6f2e44] bg-[#221f19] px-4 py-3 text-[11px] text-[#b5a990]">
                Waiting for initial genomes to emerge from the Alchemy 079 colony…
              </div>
            ) : (
              clades.map((c) => {
                const { row, col } = getTileRect(c.signatureTile);
                return (
                  <article
                    key={c.lineageId}
                    className="flex flex-col justify-between gap-2.5 border border-[#8a6f2e66] bg-[#221f19] p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="shrink-0 border border-[#8a6f2e66] bg-[#0e0d0a]"
                        style={{
                          width: thumbPx,
                          height: thumbPx,
                          backgroundImage: `url(${ATLAS_SRC})`,
                          backgroundSize: `${sheetW}px ${sheetH}px`,
                          backgroundPosition: `-${col * thumbPx}px -${row * thumbPx}px`,
                          imageRendering: 'pixelated',
                        }}
                        role="img"
                        aria-label={`Lineage ${c.lineageId} signature mask ${c.signatureTile}`}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#c8a24a]">
                          Clade #{c.lineageId}
                        </div>
                        <div className="text-[10px] tabular-nums text-[#e8ddc5]">
                          mask #{c.signatureTile} · {c.count} cells
                        </div>
                        <div className="text-[10px] text-[#b5a990]">
                          gen {c.avgGen.toFixed(1)} · fit {c.meanFitness.toFixed(2)} · {c.dominantMed}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        className="gm-btn flex-1 px-2 py-1 text-[10px]"
                        onClick={() => onBindCladeMask('torso', c.signatureTile)}
                      >
                        Bind Torso
                      </button>
                      <button
                        type="button"
                        className="gm-btn flex-1 px-2 py-1 text-[10px]"
                        onClick={() => onBindCladeMask('limbs', c.signatureTile)}
                      >
                        Bind Limbs
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
