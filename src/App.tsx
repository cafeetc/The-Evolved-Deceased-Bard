import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtlasPanel } from './components/AtlasPanel';
import { EvolutionPanel } from './components/EvolutionPanel';
import { GlyphmanBar } from './components/GlyphmanBar';
import { GlyphmanStage } from './components/GlyphmanStage';
import { MetricsCharts } from './components/MetricsCharts';
import atlasMetaRaw from './glyphman/atlasMeta.json';
import {
  DEFAULT_ATLAS_BINDINGS,
  buildAtlasPools,
  parseAtlasMeta,
  type RawAtlasTuple,
} from './glyphman/atlas';
import { MAX_HISTORY, VARIANTS, buildGlyphmanCsv } from './glyphman/constants';
import type {
  AtlasBindings,
  AtlasPartSlot,
  EvolutionClade,
  EvolutionConfig,
  FaceMode,
  GlyphmanTelemetryPoint,
  GlyphmanVariant,
  GolPatternId,
  GolRuleId,
  ModelId,
  RenderMode,
  WalkKeys,
} from './glyphman/types';

const NEXT_FACE: Record<FaceMode, FaceMode> = {
  purple: 'green',
  green: 'orig',
  orig: 'purple',
};

const NEXT_RENDER: Record<RenderMode, RenderMode> = {
  hybrid: 'masks',
  masks: 'glyphs',
  glyphs: 'hybrid',
};

const NEXT_GOL_RULE: Record<GolRuleId, GolRuleId> = {
  conway: 'highlife',
  highlife: 'coral',
  coral: 'seeds',
  seeds: 'conway',
};

const KEY_MAP: Record<string, keyof WalkKeys> = {
  w: 'w',
  a: 'a',
  s: 's',
  d: 'd',
  ArrowUp: 'w',
  ArrowLeft: 'a',
  ArrowDown: 's',
  ArrowRight: 'd',
};

export default function App() {
  const atlasTiles = useMemo(() => parseAtlasMeta(atlasMetaRaw as RawAtlasTuple[]), []);
  const atlasPools = useMemo(() => buildAtlasPools(atlasTiles), [atlasTiles]);

  const [variant, setVariant] = useState<GlyphmanVariant>(VARIANTS[0]);
  const [model, setModel] = useState<ModelId>('codex');
  const [faceMode, setFaceMode] = useState<FaceMode>('purple');
  const [renderMode, setRenderMode] = useState<RenderMode>('masks');
  const [atlasBindings, setAtlasBindings] = useState<AtlasBindings>(DEFAULT_ATLAS_BINDINGS);
  const [poseMode, setPoseMode] = useState(true);
  const [artOn, setArtOn] = useState(true);
  const [showBonds, setShowBonds] = useState(true);
  const [showEngine, setShowEngine] = useState(false);
  const [showNarr, setShowNarr] = useState(false);
  const [reseedSeq, setReseedSeq] = useState(0);
  const [resetPoseSeq, setResetPoseSeq] = useState(0);
  const [hudText, setHudText] = useState(
    'waking engine · loading Alchemy 079 and 844-mask Atlas models',
  );
  const [activeWalk, setActiveWalk] = useState<WalkKeys>({ w: 0, a: 0, s: 0, d: 0 });
  const [history, setHistory] = useState<GlyphmanTelemetryPoint[]>([]);
  const [evolutionConfig, setEvolutionConfig] = useState<EvolutionConfig>({
    enabled: true,
    mutationRate: 0.12,
    selectionPressure: 0.45,
    golEnabled: true,
    golVisible: true,
    golRule: 'conway',
  });
  const [clades, setClades] = useState<EvolutionClade[]>([]);
  const [golSeedReq, setGolSeedReq] = useState<{ seq: number; pattern: GolPatternId }>({
    seq: 0,
    pattern: 'r-pentomino',
  });
  const [golClearSeq, setGolClearSeq] = useState(0);
  const [mutateWaveSeq, setMutateWaveSeq] = useState(0);

  const walkKeysRef = useRef<WalkKeys>({ w: 0, a: 0, s: 0, d: 0 });

  const setWalkKey = useCallback((key: keyof WalkKeys, pressed: boolean) => {
    const val = pressed ? 1 : 0;
    if (walkKeysRef.current[key] === val) return;
    walkKeysRef.current[key] = val;
    setActiveWalk({ ...walkKeysRef.current });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      const mapped = KEY_MAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (mapped) {
        setWalkKey(mapped, true);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = KEY_MAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (mapped) setWalkKey(mapped, false);
    };
    const onBlur = () => {
      walkKeysRef.current = { w: 0, a: 0, s: 0, d: 0 };
      setActiveWalk({ w: 0, a: 0, s: 0, d: 0 });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [setWalkKey]);

  const handleTelemetrySample = useCallback((pt: GlyphmanTelemetryPoint) => {
    setHistory((prev) => {
      if (prev.length >= MAX_HISTORY) {
        return [...prev.slice(prev.length - MAX_HISTORY + 1), pt];
      }
      return [...prev, pt];
    });
  }, []);

  const handleExportCsv = useCallback(() => {
    if (!history.length) return;
    const csv = buildGlyphmanCsv(history);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glyphman-${variant.id}-${model}-telemetry.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [history, model, variant.id]);

  const handleBindSlot = useCallback((slot: AtlasPartSlot, tileIdx: number) => {
    setAtlasBindings((prev) => ({
      ...prev,
      [slot]: prev[slot] === tileIdx ? undefined : tileIdx,
    }));
    // Ensure bindings are immediately visible if user was on pure glyph mode
    setRenderMode((prev) => (prev === 'glyphs' ? 'hybrid' : prev));
  }, []);

  const handleClearBindings = useCallback(() => {
    setAtlasBindings({});
  }, []);

  const handleJumpEvolution = useCallback(() => {
    document.getElementById('evolution')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleJumpAssets = useCallback(() => {
    document.getElementById('assets')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleJumpTelemetry = useCallback(() => {
    document.getElementById('telemetry')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleUpdateEvoConfig = useCallback((patch: Partial<EvolutionConfig>) => {
    setEvolutionConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSeedGolPattern = useCallback((pattern: GolPatternId) => {
    setGolSeedReq((prev) => ({ seq: prev.seq + 1, pattern }));
  }, []);

  const handleClearGol = useCallback(() => {
    setGolClearSeq((n) => n + 1);
  }, []);

  const handleMutationWave = useCallback(() => {
    setMutateWaveSeq((n) => n + 1);
  }, []);

  useEffect(() => {
    const bar = document.getElementById('bar');
    if (!bar) return;
    const fit = () => {
      document.documentElement.style.setProperty('--barh', `${bar.offsetHeight}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  const latest = history.length ? history[history.length - 1] : null;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#1c1a16] text-[#e8ddc5]">
      <GlyphmanBar
        variant={variant}
        model={model}
        faceMode={faceMode}
        renderMode={renderMode}
        golRule={evolutionConfig.golRule}
        golEnabled={evolutionConfig.golEnabled}
        evoEnabled={evolutionConfig.enabled}
        poseMode={poseMode}
        artOn={artOn}
        showBonds={showBonds}
        showEngine={showEngine}
        showNarr={showNarr}
        hudText={hudText}
        activeWalk={activeWalk}
        onSelectVariant={setVariant}
        onSelectModel={setModel}
        onCycleFace={() => setFaceMode((f) => NEXT_FACE[f])}
        onCycleRender={() => setRenderMode((r) => NEXT_RENDER[r])}
        onCycleGolRule={() =>
          setEvolutionConfig((prev) => ({
            ...prev,
            golEnabled: true,
            golRule: NEXT_GOL_RULE[prev.golRule],
          }))
        }
        onToggleEvo={() =>
          setEvolutionConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
        }
        onMutationWave={handleMutationWave}
        onTogglePose={() => setPoseMode((p) => !p)}
        onResetPose={() => setResetPoseSeq((n) => n + 1)}
        onToggleArt={() => setArtOn((a) => !a)}
        onReseed={() => setReseedSeq((n) => n + 1)}
        onToggleBonds={() => setShowBonds((b) => !b)}
        onToggleEngine={() => setShowEngine((e) => !e)}
        onToggleNarr={() => setShowNarr((n) => !n)}
        onWalkKey={setWalkKey}
        onJumpEvolution={handleJumpEvolution}
        onJumpAssets={handleJumpAssets}
        onJumpTelemetry={handleJumpTelemetry}
      />

      <main>
        <GlyphmanStage
          variant={variant}
          model={model}
          faceMode={faceMode}
          renderMode={renderMode}
          atlasBindings={atlasBindings}
          atlasPools={atlasPools}
          evolutionConfig={evolutionConfig}
          golSeedReq={golSeedReq}
          golClearSeq={golClearSeq}
          mutateWaveSeq={mutateWaveSeq}
          poseMode={poseMode}
          artOn={artOn}
          showBonds={showBonds}
          showEngine={showEngine}
          showNarr={showNarr}
          reseedSeq={reseedSeq}
          resetPoseSeq={resetPoseSeq}
          walkKeysRef={walkKeysRef}
          onHudUpdate={setHudText}
          onTelemetrySample={handleTelemetrySample}
          onCladesUpdate={setClades}
        />

        <EvolutionPanel
          config={evolutionConfig}
          clades={clades}
          genMax={latest?.genMax ?? 0}
          genAvg={latest?.genAvg ?? 0}
          speciesCount={latest?.speciesCount ?? 0}
          meanFitness={latest?.meanFitness ?? 0}
          golAlive={latest?.golAlive ?? 0}
          mutations={latest?.mutations ?? 0}
          deaths={latest?.deaths ?? 0}
          onUpdateConfig={handleUpdateEvoConfig}
          onSeedPattern={handleSeedGolPattern}
          onClearGol={handleClearGol}
          onMutationWave={handleMutationWave}
          onBindCladeMask={handleBindSlot}
        />

        <AtlasPanel
          tiles={atlasTiles}
          bindings={atlasBindings}
          renderMode={renderMode}
          onBindSlot={handleBindSlot}
          onClearBindings={handleClearBindings}
          onSetRenderMode={setRenderMode}
        />

        <MetricsCharts history={history} latest={latest} onExportCsv={handleExportCsv} />
      </main>
    </div>
  );
}
