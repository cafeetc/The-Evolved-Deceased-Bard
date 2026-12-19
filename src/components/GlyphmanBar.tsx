import { MODELS, VARIANTS } from '../glyphman/constants';
import type {
  FaceMode,
  GlyphmanVariant,
  GolRuleId,
  ModelId,
  RenderMode,
  WalkKeys,
} from '../glyphman/types';
import { ATLAS_MODEL_SPECS } from '../glyphman/atlasModels';
import { GOL_RULE_MAP } from '../glyphman/lifeEngine';

interface GlyphmanBarProps {
  variant: GlyphmanVariant;
  model: ModelId;
  faceMode: FaceMode;
  renderMode: RenderMode;
  golRule: GolRuleId;
  golEnabled: boolean;
  evoEnabled: boolean;
  poseMode: boolean;
  artOn: boolean;
  showBonds: boolean;
  showEngine: boolean;
  showNarr: boolean;
  hudText: string;
  activeWalk: WalkKeys;
  onSelectVariant: (v: GlyphmanVariant) => void;
  onSelectModel: (m: ModelId) => void;
  onCycleFace: () => void;
  onCycleRender: () => void;
  onCycleGolRule: () => void;
  onToggleEvo: () => void;
  onMutationWave: () => void;
  onTogglePose: () => void;
  onResetPose: () => void;
  onToggleArt: () => void;
  onReseed: () => void;
  onToggleBonds: () => void;
  onToggleEngine: () => void;
  onToggleNarr: () => void;
  onWalkKey: (key: keyof WalkKeys, pressed: boolean) => void;
  onJumpEvolution: () => void;
  onJumpAssets: () => void;
  onJumpTelemetry: () => void;
}

const WALK_KEYS: Array<{ k: keyof WalkKeys; label: string }> = [
  { k: 'w', label: 'W' },
  { k: 'a', label: 'A' },
  { k: 's', label: 'S' },
  { k: 'd', label: 'D' },
];

export function GlyphmanBar({
  variant,
  model,
  faceMode,
  renderMode,
  golRule,
  golEnabled,
  evoEnabled,
  poseMode,
  artOn,
  showBonds,
  showEngine,
  showNarr,
  hudText,
  activeWalk,
  onSelectVariant,
  onSelectModel,
  onCycleFace,
  onCycleRender,
  onCycleGolRule,
  onToggleEvo,
  onMutationWave,
  onTogglePose,
  onResetPose,
  onToggleArt,
  onReseed,
  onToggleBonds,
  onToggleEngine,
  onToggleNarr,
  onWalkKey,
  onJumpEvolution,
  onJumpAssets,
  onJumpTelemetry,
}: GlyphmanBarProps) {
  const ruleSpec = GOL_RULE_MAP[golRule];
  return (
    <header
      id="bar"
      className="sticky top-0 z-20 flex flex-wrap items-center gap-[5px] border-b border-[#8a6f2e55] bg-[#23201a] px-2.5 pt-[calc(env(safe-area-inset-top)+5px)] pb-1.5"
    >
      <b className="mr-1 text-[11px] tracking-[0.14em] text-[#c8a24a] whitespace-nowrap">
        ◈ GLYPHMAN
      </b>

      <div className="inline-flex flex-wrap gap-[3px]" role="group" aria-label="Variants">
        {VARIANTS.map((v) => (
          <button
            key={v.id}
            type="button"
            className="gm-btn"
            aria-pressed={variant.id === v.id}
            onClick={() => onSelectVariant(v)}
          >
            {v.name}
          </button>
        ))}
      </div>

      <span className="mx-0.5 hidden h-4 w-px bg-[#8a6f2e44] sm:inline-block" aria-hidden="true" />

      <div className="inline-flex flex-wrap gap-[3px]" role="group" aria-label="Models">
        {MODELS.map((m) => {
          const spec = ATLAS_MODEL_SPECS[m];
          return (
            <button
              key={m}
              type="button"
              className="gm-btn"
              title={`${spec.name} — ${spec.subtitle} (844-mask atlas)`}
              aria-pressed={model === m}
              onClick={() => onSelectModel(m)}
            >
              {spec.name}
            </button>
          );
        })}
      </div>

      <span className="mx-0.5 hidden h-4 w-px bg-[#8a6f2e44] sm:inline-block" aria-hidden="true" />

      <div
        id="wasd"
        className="inline-flex gap-[2px]"
        role="group"
        aria-label="Walk controls"
        title="Walk: hold W A S D (or the arrow keys)"
      >
        {WALK_KEYS.map(({ k, label }) => (
          <button
            key={k}
            type="button"
            className="gm-btn min-w-[26px] px-1 text-center"
            aria-label={`Walk ${label}`}
            aria-pressed={activeWalk[k] > 0}
            onPointerDown={(e) => {
              e.preventDefault();
              onWalkKey(k, true);
            }}
            onPointerUp={() => onWalkKey(k, false)}
            onPointerLeave={() => onWalkKey(k, false)}
            onPointerCancel={() => onWalkKey(k, false)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onWalkKey(k, true);
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                onWalkKey(k, false);
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="gm-btn"
        aria-pressed={poseMode}
        title="Drag the brass ring handles to pose the body"
        onClick={onTogglePose}
      >
        Pose
      </button>

      <button type="button" className="gm-btn" onClick={onResetPose}>
        Reset
      </button>

      <span className="mx-0.5 hidden h-4 w-px bg-[#8a6f2e44] sm:inline-block" aria-hidden="true" />

      <button type="button" className="gm-btn" onClick={onCycleFace}>
        Face · {faceMode}
      </button>

      <button
        type="button"
        className="gm-btn"
        title="Switch between hybrid mask+glyph, pure mask atlas, or living ink glyphs"
        onClick={onCycleRender}
      >
        Render · {renderMode}
      </button>

      <button
        type="button"
        className="gm-btn"
        aria-pressed={artOn}
        title="Colour and medium forces, mixing and offspring"
        onClick={onToggleArt}
      >
        Art
      </button>

      <button
        type="button"
        className="gm-btn"
        aria-pressed={showBonds}
        onClick={onToggleBonds}
      >
        Bonds
      </button>

      <button
        type="button"
        className="gm-btn"
        aria-pressed={evoEnabled}
        title="Toggle Artificial Life genome replication, mutation & natural selection"
        onClick={onToggleEvo}
      >
        Evo
      </button>

      <button
        type="button"
        className="gm-btn"
        title="Cycle Game of Life cellular automaton rule set"
        onClick={onCycleGolRule}
      >
        GoL · {golEnabled ? ruleSpec.notation : 'off'}
      </button>

      <button
        type="button"
        className="gm-btn border-[#c8a24a66] text-[#e8ddc5]"
        title="Trigger an immediate mutation wave across living genomes"
        onClick={onMutationWave}
      >
        Mutate
      </button>

      <button type="button" className="gm-btn" onClick={onReseed}>
        Reseed
      </button>

      <button
        type="button"
        className="gm-btn"
        aria-pressed={showEngine}
        onClick={onToggleEngine}
      >
        Engine
      </button>

      <button
        type="button"
        className="gm-btn"
        aria-pressed={showNarr}
        title="Toggle documentary narration captions"
        onClick={onToggleNarr}
      >
        Narrate
      </button>

      <span className="mx-0.5 hidden h-4 w-px bg-[#8a6f2e44] sm:inline-block" aria-hidden="true" />

      <div className="inline-flex flex-wrap gap-[3px]" role="navigation" aria-label="Sections">
        <button type="button" className="gm-btn border-transparent bg-transparent text-[#c8b99a] hover:bg-[#302b21]" onClick={onJumpEvolution}>
          Evolution
        </button>
        <button type="button" className="gm-btn border-transparent bg-transparent text-[#c8b99a] hover:bg-[#302b21]" onClick={onJumpAssets}>
          Assets
        </button>
        <button type="button" className="gm-btn border-transparent bg-transparent text-[#c8a24a] hover:bg-[#302b21]" onClick={onJumpTelemetry}>
          Telemetry
        </button>
      </div>

      <div
        id="hud"
        data-testid="glyphman-hud"
        className="w-full flex-[1_1_100%] truncate text-[10px] leading-[1.35] text-[#c8bca3]/85"
      >
        {hudText}
      </div>
    </header>
  );
}
