import { useEffect, useRef, useState } from 'react';
import {
  createArtPhysicsState,
  resolveParticleFill,
  rybToHsl,
  stepArtPhysics,
} from '../glyphman/artPhysics';
import {
  ENGINE_WORLD_H,
  ENGINE_WORLD_W,
  GLYPHS,
  MAX_BONDS_BUFFER,
  MAX_PARTICLES,
  MEDIUM_ORDER,
  POSE_HANDLES,
  createSeededRng,
  toRig,
  toWorld,
} from '../glyphman/constants';
import { createFaunaState, drawBioCell, stepAndDrawFauna } from '../glyphman/fauna';
import {
  buildFigure,
  cloneJoints,
  createWalkState,
  dragJoint,
  resetWalkState,
  stepWalkPose,
  writePosePositions,
} from '../glyphman/skeleton';
import {
  AtlasStampCache,
  pickMaskTile,
  resolvePartSlot,
  type AtlasCategoryPools,
} from '../glyphman/atlas';
import { buildAtlasPartBoxes } from '../glyphman/atlasModels';
import {
  computeTopClades,
  createEvolutionState,
  crossoverAndMutate,
  resetEvolutionState,
  seedGenomeForParticle,
  stepEvolutionTick,
  triggerMutationWave,
  type EvolutionState,
} from '../glyphman/evolution';
import {
  clearLifeGrid,
  createLifeGrid,
  depositParticleLife,
  depositTrailAtWorld,
  drawLifeGridOverlay,
  sampleNutrientAtWorld,
  sampleNutrientGradient,
  seedLifePattern,
  stepLifeGrid,
  type LifeGrid,
} from '../glyphman/lifeEngine';
import type {
  AtlasBindings,
  EvolutionClade,
  EvolutionConfig,
  FaceMode,
  GlyphmanBridgeWindow,
  GlyphmanTelemetryPoint,
  GlyphmanVariant,
  GolPatternId,
  JointMap,
  JointName,
  LocalPoseItem,
  MediumId,
  ModelId,
  RenderMode,
  WalkKeys,
} from '../glyphman/types';



interface GlyphmanStageProps {
  variant: GlyphmanVariant;
  model: ModelId;
  faceMode: FaceMode;
  renderMode: RenderMode;
  atlasBindings: AtlasBindings;
  atlasPools: AtlasCategoryPools;
  evolutionConfig: EvolutionConfig;
  golSeedReq: { seq: number; pattern: GolPatternId };
  golClearSeq: number;
  mutateWaveSeq: number;
  poseMode: boolean;
  artOn: boolean;
  showBonds: boolean;
  showEngine: boolean;
  showNarr: boolean;
  reseedSeq: number;
  resetPoseSeq: number;
  walkKeysRef: React.MutableRefObject<WalkKeys>;
  onHudUpdate: (text: string) => void;
  onTelemetrySample: (pt: GlyphmanTelemetryPoint) => void;
  onCladesUpdate: (clades: EvolutionClade[]) => void;
  onReadyChange?: (ready: boolean) => void;
}

function injectEngineBridge(win: GlyphmanBridgeWindow): void {
  const script1 =
    "window.__gm=(buf)=>{const ps=chaos.particles,n=Math.min(ps.length,buf.length/8|0);for(let i=0;i<n;i++){const q=ps[i],o=i*8;buf[o]=q.x;buf[o+1]=q.y;buf[o+2]=q.k;buf[o+3]=q.e;buf[o+4]=q.degree||0;buf[o+5]=q.vx;buf[o+6]=q.vy;buf[o+7]=q.id;}return n;};" +
    "window.__gb=(buf)=>{const m=new Map(),ps=chaos.particles;for(let i=0;i<ps.length;i++)m.set(ps[i].id,i);let n=0;for(const b of chaos.bonds){const a=m.get(b.a),c=m.get(b.b);if(a!=null&&c!=null&&n*2+1<buf.length){buf[n*2]=a;buf[n*2+1]=c;n++;}}return n;};" +
    "window.__seed=(P,B,L)=>{if(!chaos.active)chaosClick(320,400);chaos.particles.length=0;chaos.bonds.length=0;for(let k=0;k<L.length&&k<chaos.laws.length;k++)Object.assign(chaos.laws[k],L[k]);for(const p of P)addParticle(p[0],p[1],p[2],p[3],0);const ps=chaos.particles;for(const q of ps){q.vx=0;q.vy=0;}for(const b of B){const a=ps[b[0]],c=ps[b[1]];if(a&&c)chaos.bonds.push({a:a.id,b:c.id,rest:b[2],strength:b[3],bornTick:chaos.steps,strainDose:0,peakStrain:0});}return ps.map(q=>q.id);};" +
    "window.__pose=(ids,xy)=>{const m=new Map(chaos.particles.map(q=>[q.id,q]));for(let i=0;i<ids.length;i++){const q=m.get(ids[i]);if(q){q.x=xy[i*2];q.y=xy[i*2+1];q.vx=0;q.vy=0;}}};" +
    "window.__rest=()=>{const m=new Map(chaos.particles.map(q=>[q.id,q]));for(const b of chaos.bonds){const a=m.get(b.a),c=m.get(b.b);if(a&&c)b.rest=Math.max(4,Math.hypot(c.x-a.x,c.y-a.y));}};";

  const script2 =
    "window.__push=(buf,n)=>{const ps=chaos.particles;for(let i=0;i<n&&i<ps.length;i++){ps[i].vx+=buf[i*2];ps[i].vy+=buf[i*2+1];}};" +
    "window.__spawn=(x,y,k,e,a,b)=>{const cx=Math.max(16,Math.min(624,x)),cy=Math.max(16,Math.min(784,y));const id0=chaos.nextId;addParticle(cx,cy,k,e,0);if(chaos.nextId===id0)return -1;const q=chaos.particles[chaos.particles.length-1];if(!q)return -1;q.vx=0;q.vy=0;for(const pid of [a,b])chaos.bonds.push({a:q.id,b:pid,rest:9,strength:.4,bornTick:chaos.steps,strainDose:0,peakStrain:0});return q.id;};" +
    "window.__kill=(id)=>{const ps=chaos.particles,i=ps.findIndex(q=>q.id===id);if(i>=0)ps.splice(i,1);for(let j=chaos.bonds.length-1;j>=0;j--){const b=chaos.bonds[j];if(b.a===id||b.b===id)chaos.bonds.splice(j,1);}};" +
    "window.__clamp=(pad=14)=>{const ps=chaos.particles;for(let i=0;i<ps.length;i++){const q=ps[i];if(q.x<pad){q.x=pad;if(q.vx<0)q.vx*=-0.35;}else if(q.x>640-pad){q.x=640-pad;if(q.vx>0)q.vx*=-0.35;}if(q.y<pad){q.y=pad;if(q.vy<0)q.vy*=-0.35;}else if(q.y>800-pad){q.y=800-pad;if(q.vy>0)q.vy*=-0.35;}}};";

  try {
    win.eval(script1);
    win.eval(script2);
  } catch {
    // Bridge retry handled if engine finishes booting slightly later
  }
}

export function GlyphmanStage({
  variant,
  model,
  faceMode,
  renderMode,
  atlasBindings,
  atlasPools,
  evolutionConfig,
  golSeedReq,
  golClearSeq,
  mutateWaveSeq,
  poseMode,
  artOn,
  showBonds,
  showEngine,
  showNarr,
  reseedSeq,
  resetPoseSeq,
  walkKeysRef,
  onHudUpdate,
  onTelemetrySample,
  onCladesUpdate,
  onReadyChange,
}: GlyphmanStageProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stampCacheRef = useRef<AtlasStampCache | null>(null);
  const [narrText, setNarrText] = useState('');
  const [narrVisible, setNarrVisible] = useState(false);
  const narrTimerRef = useRef<number>(0);

  useEffect(() => {
    const cache = new AtlasStampCache();
    stampCacheRef.current = cache;
    void cache.load();
  }, []);

  // Live refs so rAF loop never re-binds or triggers 60Hz React renders
  const propsRef = useRef({
    variant,
    model,
    faceMode,
    renderMode,
    atlasBindings,
    atlasPools,
    evolutionConfig,
    poseMode,
    artOn,
    showBonds,
    showEngine,
    showNarr,
    onHudUpdate,
    onTelemetrySample,
    onCladesUpdate,
    onReadyChange,
  });
  propsRef.current = {
    variant,
    model,
    faceMode,
    renderMode,
    atlasBindings,
    atlasPools,
    evolutionConfig,
    poseMode,
    artOn,
    showBonds,
    showEngine,
    showNarr,
    onHudUpdate,
    onTelemetrySample,
    onCladesUpdate,
    onReadyChange,
  };

  const simRef = useRef<{
    win: GlyphmanBridgeWindow | null;
    viewEl: HTMLElement | null;
    ready: boolean;
    joints: JointMap | null;
    ids: number[];
    localPose: LocalPoseItem[];
    poseBuf: Float32Array;
    drag: JointName | null;
    map: { ox: number; oy: number; sc: number };
    lastRectT: number;
    walk: ReturnType<typeof createWalkState>;
    art: ReturnType<typeof createArtPhysicsState>;
    fauna: ReturnType<typeof createFaunaState>;
    lifeGrid: LifeGrid;
    evo: EvolutionState;
    golAccum: number;
    evoAccum: number;
    lastEvoSummary: {
      genMax: number;
      genAvg: number;
      speciesCount: number;
      meanFitness: number;
      births: number;
      deaths: number;
    };
    rng: () => number;
    stormTimer: number;
    partBuf: Float32Array;
    bondBuf: Uint16Array;
    quorumBuf: Uint8Array;
    sporeList: number[];
    ripples: Array<{ x: number; y: number; r: number; maxR: number; hue: number; age: number; dur: number }>;
    chemoBuf: Float32Array;
    fontCache: Record<number, string>;
    drawT: number;
    lastW: number;
    bootTime: number;
    lastSampleT: number;
    lastCladesT: number;
    frameN: number;
    seedToken: number;
  }>({
    win: null,
    viewEl: null,
    ready: false,
    joints: null,
    ids: [],
    localPose: [],
    poseBuf: new Float32Array(0),
    drag: null,
    map: { ox: 0, oy: 0, sc: 1 },
    lastRectT: -10,
    walk: createWalkState(),
    art: createArtPhysicsState(MAX_PARTICLES),
    fauna: createFaunaState(),
    lifeGrid: createLifeGrid(),
    evo: createEvolutionState(),
    golAccum: 0,
    evoAccum: 0,
    lastEvoSummary: {
      genMax: 0,
      genAvg: 0,
      speciesCount: 0,
      meanFitness: 0.5,
      births: 0,
      deaths: 0,
    },
    rng: createSeededRng(12345),
    stormTimer: 0,
    partBuf: new Float32Array(MAX_PARTICLES * 8),
    bondBuf: new Uint16Array(MAX_BONDS_BUFFER),
    quorumBuf: new Uint8Array(0),
    sporeList: [],
    ripples: [],
    chemoBuf: new Float32Array(MAX_PARTICLES * 2),
    fontCache: {},
    drawT: 0,
    lastW: 0,
    bootTime: performance.now(),
    lastSampleT: 0,
    lastCladesT: 0,
    frameN: 0,
    seedToken: 0,
  });

  const applyPoseNow = () => {
    const st = simRef.current;
    if (!st.win || !st.joints || !st.ids.length || !st.win.__pose) return;
    if (st.poseBuf.length !== st.ids.length * 2) {
      st.poseBuf = new Float32Array(st.ids.length * 2);
    }
    writePosePositions(st.joints, st.localPose, st.poseBuf);
    try {
      st.win.__pose(st.ids, st.poseBuf);
    } catch {
      // ignore transient iframe unload
    }
  };

  const seedActiveFigure = async (v: GlyphmanVariant, m: ModelId, fm: FaceMode) => {
    const st = simRef.current;
    if (!st.win || !st.ready) return;
    const token = ++st.seedToken;
    window.clearInterval(st.stormTimer);
    st.stormTimer = 0;

    // Reset RNG slightly per seed? Keep template deterministic seeded RNG stream
    const fig = await buildFigure(v, m, fm, st.rng);
    if (token !== st.seedToken || !st.win) return;

    const laws = [0, 1, 2, 3, 4, 5].map((k) => ({
      ...v.laws,
      mass: (v.laws.mass ?? 1) * (0.7 + 0.15 * k),
    }));

    if (!st.win.__seed) {
      injectEngineBridge(st.win);
    }
    if (!st.win.__seed) return;

    const rawIds = st.win.__seed(fig.P, fig.B, laws);
    st.ids = Array.from(rawIds);
    st.localPose = fig.LP;
    st.poseBuf = new Float32Array(st.ids.length * 2);
    resetWalkState(st.walk);
    st.art.births = 0;
    st.art.muds = 0;
    st.art.repels = 0;
    st.art.children.length = 0;
    st.art.info = new Map(st.ids.map((id, i) => [id, fig.INF[i]]));
    resetEvolutionState(st.evo);
    const initialSpecies = new Set<number>();
    for (let i = 0; i < st.ids.length; i++) {
      const g = seedGenomeForParticle(
        st.evo,
        st.ids[i],
        fig.INF[i],
        propsRef.current.atlasBindings,
        propsRef.current.atlasPools,
        st.rng,
      );
      initialSpecies.add(g.tileIdx);
    }
    if (st.lifeGrid.aliveCount === 0) {
      seedLifePattern(st.lifeGrid, 'r-pentomino', undefined, undefined, st.rng);
      seedLifePattern(st.lifeGrid, 'glider', undefined, undefined, st.rng);
    }
    st.lastEvoSummary = {
      genMax: 0,
      genAvg: 0,
      speciesCount: initialSpecies.size,
      meanFitness: 0.5,
      births: 0,
      deaths: 0,
    };
    propsRef.current.onCladesUpdate(computeTopClades(st.evo, 5));
    st.ripples.length = 0;
    st.joints = cloneJoints();
    st.drag = null;
    st.frameN = 0;

    if (v.water) {
      try {
        st.win.eval(
          "(()=>{const w=chaos.media.water;for(let y=120;y<158;y++)for(let x=30;x<98;x++){const dx=(x-64)/32,dy=(y-139)/10;if(dx*dx+dy*dy<1){w[y*GW+x]=1;if(chaos.dirty&&chaos.dirty.add)chaos.dirty.add(y*GW+x);}}})()",
        );
      } catch {
        // ignore
      }
    }
    if (v.storm) {
      st.stormTimer = window.setInterval(() => {
        try {
          st.win?.eval('randomEnvironmentalEvent()');
        } catch {
          // ignore
        }
      }, 5000);
    }
  };

  // Show/hide engine consoleDock cleanly and invalidate cached view rect
  useEffect(() => {
    const st = simRef.current;
    if (!st.win || !st.ready) return;
    st.lastRectT = -10;
    try {
      const dock = st.win.document.getElementById('consoleDock');
      if (dock) dock.style.display = showEngine ? '' : 'none';
    } catch {
      // ignore
    }
  }, [showEngine]);

  // Update faceplate hue immediately when cycling faceMode
  useEffect(() => {
    for (const inf of simRef.current.art.info.values()) {
      if (inf.fp) {
        inf.hue = faceMode === 'green' ? 180 : 300;
      }
    }
  }, [faceMode]);

  // Reseed whenever variant, model, or explicit reseedSeq changes
  const didMountSeedRef = useRef(false);
  useEffect(() => {
    if (!didMountSeedRef.current) {
      didMountSeedRef.current = true;
      return;
    }
    if (simRef.current.ready) {
      void seedActiveFigure(variant, model, faceMode);
    }
  }, [variant.id, model, reseedSeq]);

  // Reset pose trigger
  const didMountPoseRef = useRef(false);
  useEffect(() => {
    if (!didMountPoseRef.current) {
      didMountPoseRef.current = true;
      return;
    }
    const st = simRef.current;
    resetWalkState(st.walk);
    st.joints = cloneJoints();
    applyPoseNow();
    try {
      st.win?.__rest?.();
    } catch {
      // ignore
    }
  }, [resetPoseSeq]);

  // Clear narration overlay immediately if Narrate is toggled off
  useEffect(() => {
    if (!showNarr) {
      setNarrVisible(false);
      window.clearTimeout(narrTimerRef.current);
    }
  }, [showNarr]);

  // Seed Game of Life pattern when requested
  const didMountGolSeedRef = useRef(false);
  useEffect(() => {
    if (!didMountGolSeedRef.current) {
      didMountGolSeedRef.current = true;
      return;
    }
    const st = simRef.current;
    seedLifePattern(st.lifeGrid, golSeedReq.pattern, undefined, undefined, st.rng);
    st.frameN = 0;
  }, [golSeedReq.seq, golSeedReq.pattern]);

  // Clear Game of Life grid when requested
  const didMountGolClearRef = useRef(false);
  useEffect(() => {
    if (!didMountGolClearRef.current) {
      didMountGolClearRef.current = true;
      return;
    }
    const st = simRef.current;
    clearLifeGrid(st.lifeGrid);
    st.frameN = 0;
  }, [golClearSeq]);

  // Trigger manual mutation wave across living genomes
  const didMountMutateRef = useRef(false);
  useEffect(() => {
    if (!didMountMutateRef.current) {
      didMountMutateRef.current = true;
      return;
    }
    const st = simRef.current;
    triggerMutationWave(st.evo, atlasPools, 0.45, st.rng);
    const sp = new Set<number>();
    let genSum = 0;
    let count = 0;
    for (const g of st.evo.genomes.values()) {
      sp.add(g.tileIdx);
      genSum += g.generation;
      count++;
    }
    st.lastEvoSummary = {
      ...st.lastEvoSummary,
      genMax: st.evo.maxGeneration,
      genAvg: count ? genSum / count : 0,
      speciesCount: sp.size,
    };
    propsRef.current.onCladesUpdate(computeTopClades(st.evo, 5));
    // Emit celebratory bioluminescent ripples at mutated cell locations
    let waveRipples = 0;
    for (let i = 0; i < st.ids.length && waveRipples < 12; i += Math.max(1, (st.ids.length / 12) | 0)) {
      const o = i * 8;
      if (o + 1 < st.partBuf.length) {
        const g = st.evo.genomes.get(st.partBuf[o + 7] | 0);
        if (st.ripples.length < 48) {
          st.ripples.push({
            x: st.partBuf[o],
            y: st.partBuf[o + 1],
            r: 4,
            maxR: 34 + st.rng() * 18,
            hue: g ? Math.round(rybToHsl(g.hue)) : 168,
            age: 0,
            dur: 0.95 + st.rng() * 0.45,
          });
          waveRipples++;
        }
      }
    }
    st.lastSampleT = 0;
    st.frameN = 0;
  }, [mutateWaveSeq, atlasPools]);

  // Iframe boot + rAF render loop
  useEffect(() => {
    const iframe = iframeRef.current;
    const cv = canvasRef.current;
    if (!iframe || !cv) return;
    const cx = cv.getContext('2d');
    if (!cx) return;

    const st = simRef.current;
    let disposed = false;
    let bootTimeout = 0;

    const getFont = (px: number) => {
      const k = Math.round(px * 2);
      return st.fontCache[k] ?? (st.fontCache[k] = `700 ${k / 2}px monospace`);
    };

    const onResize = () => {
      st.lastRectT = -10;
    };
    window.addEventListener('resize', onResize);

    const handleIframeLoad = () => {
      if (disposed) return;
      const win = iframe.contentWindow as GlyphmanBridgeWindow | null;
      if (!win) return;
      st.win = win;
      st.viewEl = null;
      st.lastRectT = -10;
      injectEngineBridge(win);
      bootTimeout = window.setTimeout(() => {
        if (disposed || !st.win) return;
        try {
          const dock = st.win.document.getElementById('consoleDock');
          if (dock) dock.style.display = propsRef.current.showEngine ? '' : 'none';
          st.viewEl = st.win.document.getElementById('view');
        } catch {
          // ignore
        }
        st.ready = true;
        st.bootTime = performance.now();
        propsRef.current.onReadyChange?.(true);
        void seedActiveFigure(
          propsRef.current.variant,
          propsRef.current.model,
          propsRef.current.faceMode,
        );
      }, 850);
    };

    iframe.addEventListener('load', handleIframeLoad);
    if (iframe.contentDocument?.readyState === 'complete') {
      handleIframeLoad();
    }

    const triggerNarr = (line: string) => {
      if (!propsRef.current.showNarr) return;
      setNarrText(line);
      setNarrVisible(true);
      window.clearTimeout(narrTimerRef.current);
      narrTimerRef.current = window.setTimeout(() => setNarrVisible(false), 6500);
    };

    let rafId = 0;
    const render = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(render);
      if (!st.ready || !st.win || document.hidden) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (w === 0 || h === 0) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
        st.lastRectT = -10;
      }

      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx.clearRect(0, 0, w, h);

      let n = 0;
      let m = 0;
      try {
        n = st.win.__gm ? st.win.__gm(st.partBuf) : 0;
      } catch {
        return;
      }

      const nowSec = performance.now() / 1000;
      if (!st.viewEl || !st.viewEl.isConnected) {
        st.viewEl = st.win.document.getElementById('view');
        st.lastRectT = -10;
      }
      if (!st.viewEl) return;

      if (nowSec - st.lastRectT > 0.25) {
        const fr = iframe.getBoundingClientRect();
        const srect = cv.getBoundingClientRect();
        const vr = st.viewEl.getBoundingClientRect();
        if (vr.width < 1) return;
        st.map = {
          ox: fr.left - srect.left + vr.left,
          oy: fr.top - srect.top + vr.top,
          sc: vr.width / 640,
        };
        st.lastRectT = nowSec;
      }
      const { ox, oy, sc } = st.map;
      const paperW = ENGINE_WORLD_W * sc;
      const paperH = ENGINE_WORLD_H * sc;
      const paper = { x: ox, y: oy, w: paperW, h: paperH };

      // Keep physical engine particles inside the parchment margins
      try {
        st.win.__clamp?.(14);
      } catch {
        // ignore
      }

      const walkDt = Math.min(0.05, Math.max(0.001, nowSec - (st.lastW || nowSec)));
      st.lastW = nowSec;

      if (st.drag) {
        applyPoseNow();
      } else if (st.joints && st.ids.length) {
        const wr = stepWalkPose(st.walk, st.joints, walkKeysRef.current, walkDt);
        if (wr) {
          st.joints = wr.joints;
          applyPoseNow();
          if (wr.settled) {
            try {
              st.win.__rest?.();
            } catch {
              // ignore
            }
          }
        }
      }

      const dtm = Math.min(0.05, Math.max(0.001, nowSec - (st.drawT || nowSec)));
      st.drawT = nowSec;

      // Hard-clip ALL simulation graphics strictly to the parchment paper sheet
      cx.save();
      cx.beginPath();
      cx.rect(ox, oy, paperW, paperH);
      cx.clip();

      let dividing = 0;
      let spores = 0;
      let eps = 0;
      let quo = 0;
      let cenx = 0;
      let ceny = 0;
      st.sporeList.length = 0;

      // Quorum sensing glowing field scoped strictly to paper bounds
      const GC = 28;
      const GCW = Math.ceil(paperW / GC) + 1;
      const GCH = Math.ceil(paperH / GC) + 1;
      const qLen = GCW * GCH;
      if (st.quorumBuf.length !== qLen) {
        st.quorumBuf = new Uint8Array(qLen);
      } else {
        st.quorumBuf.fill(0);
      }
      const Q = st.quorumBuf;
      for (let i = 0; i < n; i++) {
        const o = i * 8;
        const x = ox + st.partBuf[o] * sc;
        const y = oy + st.partBuf[o + 1] * sc;
        cenx += x;
        ceny += y;
        const gx = ((x - ox) / GC) | 0;
        const gy = ((y - oy) / GC) | 0;
        if (gx >= 0 && gy >= 0 && gx < GCW && gy < GCH) {
          const gi = gy * GCW + gx;
          if (Q[gi] < 255) Q[gi]++;
        }
      }
      if (n > 0) {
        cenx = Math.max(ox + 20, Math.min(ox + paperW - 20, cenx / n));
        ceny = Math.max(oy + 20, Math.min(oy + paperH - 20, ceny / n));
      } else {
        cenx = ox + paperW * 0.5;
        ceny = oy + paperH * 0.5;
      }
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 2.4);
      for (let gi = 0; gi < Q.length; gi++) {
        if (Q[gi] >= 7) {
          quo++;
          cx.fillStyle = `rgba(110,170,150,${(0.032 + 0.06 * pulse * Math.min(1, (Q[gi] - 6) / 8)).toFixed(3)})`;
          cx.beginPath();
          cx.arc(
            ox + ((gi % GCW) + 0.5) * GC,
            oy + (((gi / GCW) | 0) + 0.5) * GC,
            GC * 0.85,
            0,
            6.283,
          );
          cx.fill();
        }
      }

      // RYB Art Physics forces + mixing + offspring + Game of Life substrate
      const curProps = propsRef.current;
      const evoCfg = curProps.evolutionConfig;
      if (evoCfg.golEnabled) {
        st.golAccum += dtm;
        if (st.golAccum >= 0.16) {
          st.golAccum = 0;
          stepLifeGrid(st.lifeGrid, evoCfg.golRule);
        }
      }

      if (curProps.artOn && n >= 2) {
        stepArtPhysics(st.art, st.partBuf, n, dtm, nowSec, true, {
          spawn: (x, y, k, e, a, b) => {
            try {
              return st.win?.__spawn ? st.win.__spawn(x, y, k, e, a, b) : -1;
            } catch {
              return -1;
            }
          },
          kill: (id) => {
            st.evo.genomes.delete(id);
            try {
              st.win?.__kill?.(id);
            } catch {
              // ignore
            }
          },
          onBirth: (childId, parentAId, parentBId, part) => {
            const pA = st.evo.genomes.get(parentAId);
            const pB = st.evo.genomes.get(parentBId) ?? null;
            if (pA) {
              const childG = crossoverAndMutate(
                st.evo,
                childId,
                pA,
                pB,
                evoCfg.mutationRate,
                curProps.atlasPools,
                part,
                st.rng,
              );
              const ci = st.art.info.get(childId);
              if (ci && st.ripples.length < 48) {
                for (let k = 0; k < n; k++) {
                  if ((st.partBuf[k * 8 + 7] | 0) === parentAId) {
                    st.ripples.push({
                      x: st.partBuf[k * 8],
                      y: st.partBuf[k * 8 + 1],
                      r: 3,
                      maxR: 26 + st.rng() * 14,
                      hue: Math.round(rybToHsl(childG.hue)),
                      age: 0,
                      dur: 0.9,
                    });
                    break;
                  }
                }
              }
            }
          },
        });
        try {
          st.win.__push?.(st.art.pushBuf, n);
        } catch {
          // ignore
        }
      }

      // Particle-Life / Physarum chemotaxis nudge toward Game of Life nutrient blooms
      if (evoCfg.enabled && evoCfg.golEnabled && n > 0 && st.lifeGrid.aliveCount > 0) {
        const cb = st.chemoBuf;
        cb.fill(0, 0, Math.min(n * 2, cb.length));
        let pushed = false;
        for (let i = 0; i < n; i++) {
          const o = i * 8;
          const id = st.partBuf[o + 7] | 0;
          const g = st.evo.genomes.get(id);
          if (!g || Math.abs(g.chemotaxis) < 0.08) continue;
          const [gx, gy] = sampleNutrientGradient(st.lifeGrid, st.partBuf[o], st.partBuf[o + 1]);
          if (gx !== 0 || gy !== 0) {
            const gain = g.chemotaxis * 0.018 * (0.6 + g.fitness * 0.4);
            cb[i * 2] = gx * gain;
            cb[i * 2 + 1] = gy * gain;
            pushed = true;
          }
        }
        if (pushed) {
          try {
            st.win.__push?.(cb, n);
          } catch {
            // ignore
          }
        }
      }

      // Artificial life genome replication, foraging & natural selection
      if (evoCfg.enabled && n > 0) {
        st.evoAccum += dtm;
        if (st.evoAccum >= 0.25) {
          const evoDt = st.evoAccum;
          st.evoAccum = 0;
          st.lastEvoSummary = stepEvolutionTick(
            st.evo,
            st.partBuf,
            n,
            st.art.info,
            evoDt,
            evoCfg.selectionPressure,
            evoCfg.mutationRate,
            curProps.atlasPools,
            st.art.children,
            {
              sampleNutrient: (wx, wy) => sampleNutrientAtWorld(st.lifeGrid, wx, wy),
              spawnChild: (_parent, wx, wy, k, rng) => {
                try {
                  const jx = Math.max(16, Math.min(ENGINE_WORLD_W - 16, wx + (rng() - 0.5) * 14));
                  const jy = Math.max(16, Math.min(ENGINE_WORLD_H - 16, wy + (rng() - 0.5) * 14));
                  const pid = _parent.id;
                  const spawned = st.win?.__spawn ? st.win.__spawn(jx, jy, k, 1.05, pid, pid) : -1;
                  if (spawned >= 0) {
                    st.art.births++;
                    if (st.ripples.length < 48) {
                      st.ripples.push({
                        x: jx,
                        y: jy,
                        r: 3,
                        maxR: 28,
                        hue: Math.round(rybToHsl(_parent.hue)),
                        age: 0,
                        dur: 1.0,
                      });
                    }
                  }
                  return spawned;
                } catch {
                  return -1;
                }
              },
              killOrganism: (id) => {
                try {
                  st.win?.__kill?.(id);
                } catch {
                  // ignore
                }
              },
              rng: st.rng,
            },
          );
        }
      }

      // Render Lenia/Physarum cellular automaton substrate directly onto parchment sheet
      drawLifeGridOverlay(cx, st.lifeGrid, ox, oy, sc, evoCfg.golVisible, nowSec);

      // Update & draw expanding birth / mutation ripples
      for (let i = st.ripples.length - 1; i >= 0; i--) {
        const rp = st.ripples[i];
        rp.age += dtm;
        if (rp.age >= rp.dur) {
          st.ripples.splice(i, 1);
          continue;
        }
        const t = rp.age / rp.dur;
        const rad = rp.r + (rp.maxR - rp.r) * (1 - Math.pow(1 - t, 2));
        const al = (1 - t) * 0.45;
        cx.strokeStyle = `hsla(${rp.hue},82%,46%,${al.toFixed(3)})`;
        cx.lineWidth = Math.max(0.7, (1 - t) * 2.2);
        cx.beginPath();
        cx.arc(ox + rp.x * sc, oy + rp.y * sc, rad * sc, 0, 6.283);
        cx.stroke();
      }

      // Subtle articulated Atlas-Native structural silhouette behind living cells
      const stampsBg = stampCacheRef.current;
      if (st.joints && stampsBg?.isReady() && curProps.renderMode !== 'glyphs') {
        const boxes = buildAtlasPartBoxes(curProps.model, st.joints);
        for (const box of boxes) {
          if (box.part === 'faceplate') continue;
          const slot = resolvePartSlot(box.part, false);
          const pinned = curProps.atlasBindings[slot];
          const tileIdx =
            typeof pinned === 'number' && pinned >= 0 ? pinned : box.tileIdx;
          const tint = box.part === 'head' || box.part === 'torso' ? '#3a3022' : '#4a3d2b';
          const stamp = stampsBg.getTintedStamp(tileIdx, tint);
          if (!stamp) continue;
          const wp = toWorld([box.cx, box.cy]);
          cx.save();
          cx.translate(ox + wp[0] * sc, oy + wp[1] * sc);
          cx.rotate(box.angle);
          cx.globalAlpha = box.part === 'torso' || box.part === 'head' ? 0.16 : 0.11;
          const dw = box.w * 0.85 * sc;
          const dh = box.h * 0.85 * sc;
          cx.drawImage(stamp, -dw * 0.5, -dh * 0.5, dw, dh);
          cx.restore();
        }
      }

      // Bonds + EPS biofilm (quiet sepia hairlines inside paper)
      if (curProps.showBonds && st.win.__gb) {
        m = st.win.__gb(st.bondBuf);
        cx.strokeStyle = 'rgba(60,48,32,.20)';
        cx.lineWidth = 0.75;
        cx.beginPath();
        for (let i = 0; i < m; i++) {
          const a = st.bondBuf[i * 2] * 8;
          const c = st.bondBuf[i * 2 + 1] * 8;
          const x0 = ox + st.partBuf[a] * sc;
          const y0 = oy + st.partBuf[a + 1] * sc;
          const x1 = ox + st.partBuf[c] * sc;
          const y1 = oy + st.partBuf[c + 1] * sc;
          cx.moveTo(x0, y0);
          cx.lineTo(x1, y0);
          cx.lineTo(x1, y1);
        }
        cx.stroke();

        cx.strokeStyle = 'rgba(150,118,70,.08)';
        cx.lineWidth = 2.6;
        cx.beginPath();
        for (let i = 0; i < m; i++) {
          const a = st.bondBuf[i * 2] * 8;
          const c = st.bondBuf[i * 2 + 1] * 8;
          if (st.partBuf[a + 4] >= 3 && st.partBuf[c + 4] >= 3) {
            eps++;
            cx.moveTo(ox + st.partBuf[a] * sc, oy + st.partBuf[a + 1] * sc);
            cx.lineTo(ox + st.partBuf[c] * sc, oy + st.partBuf[c + 1] * sc);
          }
        }
        cx.stroke();
      } else if (st.win.__gb) {
        m = st.win.__gb(st.bondBuf);
      }

      // Living ink glyphs + microbiology cells
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      for (let i = 0; i < n; i++) {
        const o = i * 8;
        const k = st.partBuf[o + 2] | 0;
        const e = st.partBuf[o + 3];
        const deg = st.partBuf[o + 4];
        const vx = st.partBuf[o + 5];
        const vy = st.partBuf[o + 6];
        const id = st.partBuf[o + 7] | 0;
        const hs = Math.imul(id + 1, 2654435761) >>> 0;
        const g = GLYPHS[k % 6];
        const ch = g[hs % g.length];
        const x = ox + st.partBuf[o] * sc;
        const y = oy + st.partBuf[o + 1] * sc;
        const px = Math.max(5, Math.min(12, (4.6 + Math.min(3, e) * 1.1) * sc * 1.7));
        const sp = Math.hypot(vx, vy);

        let tilt = (((hs >> 8) % 100) / 100 - 0.5) * 1.4;
        if (sp > 0.35) {
          const hd = Math.atan2(vy, vx);
          tilt += (((hd - tilt + 9.4247) % 6.2832) - 3.1416) * Math.min(0.8, sp * 0.25);
        }
        const cyc = (nowSec * 0.03 * (0.6 + Math.min(2, e) * 0.2) + (hs % 1000) / 1000) % 1;
        const mit = cyc > 0.88 ? (cyc - 0.88) / 0.12 : 0;
        const spore = e < 0.6 && deg === 0;
        if (mit > 0) dividing++;
        if (spore) {
          spores++;
          st.sporeList.push(x, y, id);
        }

        const inf = st.art.info.get(id);
        const genome = st.evo.genomes.get(id);
        // Couple energetic/dividing/moving organisms back into GoL cells & Physarum trails
        if (evoCfg.golEnabled) {
          if (mit > 0.35 || (e > 1.75 && (st.frameN + i) % 12 === 0)) {
            depositParticleLife(st.lifeGrid, st.partBuf[o], st.partBuf[o + 1], e, mit > 0.5);
          }
          if (sp > 0.25 && (st.frameN + i) % 8 === 0) {
            depositTrailAtWorld(st.lifeGrid, st.partBuf[o], st.partBuf[o + 1], Math.min(0.28, sp * 0.14));
          }
        }
        const fill = resolveParticleFill(inf, hs, deg, curProps.faceMode, curProps.artOn);
        const stainHue = genome
          ? rybToHsl(genome.hue)
          : inf?.hue != null
            ? rybToHsl(inf.hue)
            : hs % 360;
        const baseAlpha = (0.76 + 0.24 * Math.min(1, deg / 3)) * fill.alphaMul;
        const rMode = curProps.renderMode;
        const stamps = stampCacheRef.current;
        const useMask = (rMode === 'masks' || rMode === 'hybrid') && stamps?.isReady();
        const useGlyph = rMode === 'glyphs' || rMode === 'hybrid' || !useMask;

        cx.save();
        cx.translate(x, y);
        cx.rotate(tilt);

        if (useMask && stamps) {
          const slot = resolvePartSlot(inf?.part ?? 'limbs', spore);
          const pinned = curProps.atlasBindings[slot];
          const tileIdx =
            typeof pinned === 'number' && pinned >= 0
              ? pinned
              : genome
                ? genome.tileIdx
                : pickMaskTile(
                    hs,
                    inf?.part ?? 'limbs',
                    spore,
                    curProps.atlasBindings,
                    curProps.atlasPools,
                  );
          const stamp = stamps.getTintedStamp(tileIdx, fill.color);
          if (stamp) {
            const fitScale = genome ? 0.92 + Math.min(0.32, genome.fitness * 0.2) : 1;
            const drawSize = px * (rMode === 'masks' ? 1.95 : 1.62) * fitScale * (1 + 0.1 * cyc);
            const half = drawSize * 0.5;
            const off = mit * px * 0.45;
            cx.globalAlpha = rMode === 'masks' ? Math.min(1, baseAlpha * 0.96) : baseAlpha * 0.68;
            cx.drawImage(stamp, off - half, -half, drawSize, drawSize);
            if (mit > 0) {
              cx.drawImage(stamp, -off - half, -half, drawSize, drawSize);
            }
          }
        }

        if (useGlyph) {
          cx.font = getFont(px * (1 + 0.12 * cyc));
          cx.globalAlpha = baseAlpha;
          cx.fillStyle = fill.color;
          if (spore) {
            cx.beginPath();
            cx.arc(0, 0, px * 0.3, 0, 6.283);
            cx.lineWidth = 1.2;
            cx.strokeStyle = fill.color;
            cx.stroke();
          } else {
            const off = mit * px * 0.45;
            cx.fillText(ch, off, 0);
            if (mit > 0) {
              cx.fillText(ch, -off, 0);
              cx.globalAlpha *= 0.5;
              cx.fillRect(-off, -px * 0.04, off * 2, px * 0.08);
            }
          }
        }
        cx.restore();

        drawBioCell(
          cx,
          x,
          y,
          px,
          e,
          vx,
          vy,
          hs,
          sp,
          nowSec,
          spore,
          stainHue,
          genome?.fitness ?? 0.55,
          mit,
        );
      }

      // Pond documentary food web strictly contained inside paper sheet
      stepAndDrawFauna(st.fauna, cx, dtm, nowSec, paper, cenx, ceny, {
        spores: st.sporeList,
        hasColony: n > 0,
        onKillSpore: (id) => {
          st.art.info.delete(id);
          st.evo.genomes.delete(id);
          try {
            st.win?.__kill?.(id);
          } catch {
            // ignore
          }
        },
        onNarrate: curProps.showNarr ? triggerNarr : undefined,
      });

      // Delicate hairline pose handles
      if (curProps.poseMode && st.joints) {
        for (const name of POSE_HANDLES) {
          const world = toWorld(st.joints[name]);
          const sx = ox + world[0] * sc;
          const sy = oy + world[1] * sc;
          const active = name === st.drag;
          cx.beginPath();
          cx.arc(sx, sy, active ? 6 : 4.5, 0, 6.283);
          cx.fillStyle = active ? 'rgba(200,162,74,0.45)' : 'rgba(232,221,197,0.18)';
          cx.fill();
          cx.lineWidth = active ? 1.5 : 1;
          cx.strokeStyle = active ? 'rgba(28,26,22,0.9)' : 'rgba(58,52,42,0.5)';
          cx.stroke();
        }
      }

      // End paper-sheet clip and draw razor-thin paper framing edge
      cx.restore();
      cx.strokeStyle = 'rgba(200,162,74,0.20)';
      cx.lineWidth = 1;
      cx.strokeRect(Math.round(ox) + 0.5, Math.round(oy) + 0.5, Math.round(paperW) - 1, Math.round(paperH) - 1);

      // Read engine step tick
      let tick = 0;
      if ((st.frameN++ % 15) === 0 || nowSec - st.lastSampleT >= 0.55) {
        try {
          const rawTick = st.win.eval('chaos.steps');
          tick = typeof rawTick === 'number' ? rawTick : 0;
        } catch {
          tick = 0;
        }
      }

      if ((st.frameN - 1) % 15 === 0) {
        const v = curProps.variant;
        const es = st.lastEvoSummary;
        curProps.onHudUpdate(
          `${v.name} · ${v.lesson}   —   life ${n} · bonds ${m} · gen ${es.genMax} · sp ${es.speciesCount} · fit ${es.meanFitness.toFixed(2)} · gol ${st.lifeGrid.aliveCount} · births ${st.art.births} · tick ${tick}`,
        );
      }

      // Emit telemetry point ~1.8 Hz for Chart.js & update clades
      if (nowSec - st.lastSampleT >= 0.55 && n > 0) {
        st.lastSampleT = nowSec;
        const mediaCounts: Record<MediumId, number> = {
          watercolor: 0,
          gouache: 0,
          ink: 0,
          oil: 0,
          alcohol: 0,
          graphite: 0,
        };
        for (let i = 0; i < n; i++) {
          const id = st.partBuf[i * 8 + 7] | 0;
          const inf = st.art.info.get(id);
          if (inf && MEDIUM_ORDER.includes(inf.med)) {
            mediaCounts[inf.med]++;
          }
        }
        const es = st.lastEvoSummary;
        curProps.onTelemetrySample({
          tick,
          elapsedSec: (performance.now() - st.bootTime) / 1000,
          life: n,
          bonds: m,
          dividing,
          quorum: quo,
          spores,
          eps,
          bac: st.fauna.bac.length,
          cil: st.fauna.cil.length,
          amo: st.fauna.amo.length,
          phg: st.fauna.phg.length,
          offspring: st.art.births,
          muds: st.art.muds,
          repels: st.art.repels,
          genMax: es.genMax,
          genAvg: es.genAvg,
          speciesCount: es.speciesCount,
          meanFitness: es.meanFitness,
          golAlive: st.lifeGrid.aliveCount,
          mutations: st.evo.mutations,
          deaths: st.evo.deaths,
          variant: curProps.variant.id,
          model: curProps.model,
          mediaCounts,
        });
        if (nowSec - st.lastCladesT >= 0.55) {
          st.lastCladesT = nowSec;
          curProps.onCladesUpdate(computeTopClades(st.evo, 5));
        }
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(bootTimeout);
      window.clearTimeout(narrTimerRef.current);
      window.clearInterval(st.stormTimer);
      window.removeEventListener('resize', onResize);
      iframe.removeEventListener('load', handleIframeLoad);
    };
  }, []);

  // Pointer dragging for the O joint handles
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = simRef.current;
    if (!poseMode || !st.joints) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    const kz = r.width / (cv.clientWidth || 1);
    const x = (e.clientX - r.left) / kz;
    const y = (e.clientY - r.top) / kz;
    let best: JointName | null = null;
    let bd = 34;
    for (const name of POSE_HANDLES) {
      const world = toWorld(st.joints[name]);
      const sx = st.map.ox + world[0] * st.map.sc;
      const sy = st.map.oy + world[1] * st.map.sc;
      const d = Math.hypot(sx - x, sy - y);
      if (d < bd) {
        bd = d;
        best = name;
      }
    }
    if (best) {
      st.drag = best;
      cv.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = simRef.current;
    if (!st.drag || !st.joints) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    const kz = r.width / (cv.clientWidth || 1);
    const wx = ((e.clientX - r.left) / kz - st.map.ox) / st.map.sc;
    const wy = ((e.clientY - r.top) / kz - st.map.oy) / st.map.sc;
    const t = toRig([wx, wy]);
    dragJoint(st.joints, st.drag, t[0], t[1]);
    applyPoseNow();
  };

  const handlePointerUp = () => {
    const st = simRef.current;
    if (st.drag) {
      st.drag = null;
      try {
        st.win?.__rest?.();
      } catch {
        // ignore
      }
    }
  };

  return (
    <section
      id="stage"
      data-testid="glyphman-stage"
      className="relative h-[calc(100vh-var(--barh,92px))] min-h-[460px] w-full overflow-hidden bg-[#20201e]"
      aria-label="Glyphman Variants Alchemy 079 stage"
    >
      <iframe
        ref={iframeRef}
        id="eng"
        title="Alchemy 079 engine"
        src="/assets/alchemy-079.html"
        className="absolute inset-0 h-full w-full border-0 bg-[#20201e]"
      />
      <canvas
        ref={canvasRef}
        id="gl"
        data-testid="glyphman-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute inset-0 h-full w-full touch-none ${
          poseMode ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'
        }`}
      />
      <div
        id="narr"
        className={`gm-narr pointer-events-none absolute inset-x-0 bottom-0 z-10 px-4 pt-6 pb-[calc(10px+env(safe-area-inset-bottom))] text-center transition-opacity duration-700 ${
          showNarr && narrVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {narrText}
      </div>
    </section>
  );
}
