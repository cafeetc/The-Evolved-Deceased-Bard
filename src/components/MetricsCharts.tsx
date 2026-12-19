import { useMemo } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Download } from 'lucide-react';
import { MEDIUM_COLORS, MEDIUM_ORDER, PALETTE } from '../glyphman/constants';
import type { GlyphmanTelemetryPoint } from '../glyphman/types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend,
);

interface MetricsChartsProps {
  history: GlyphmanTelemetryPoint[];
  latest: GlyphmanTelemetryPoint | null;
  onExportCsv: () => void;
}

const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

function makeLineOptions(integerY = true): ChartOptions<'line'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'end',
        labels: {
          color: PALETTE.paperMuted,
          boxWidth: 10,
          boxHeight: 2,
          padding: 10,
          font: { family: FONT_MONO, size: 10 },
        },
      },
      tooltip: {
        backgroundColor: '#1a1712',
        borderColor: PALETTE.brassDim,
        borderWidth: 1,
        titleColor: PALETTE.brass,
        bodyColor: PALETTE.paper,
        titleFont: { family: FONT_MONO, size: 10 },
        bodyFont: { family: FONT_MONO, size: 10 },
        padding: 8,
      },
    },
    scales: {
      x: {
        ticks: {
          color: '#a89d86',
          maxTicksLimit: 6,
          font: { family: FONT_MONO, size: 9.5 },
        },
        grid: { color: 'rgba(138, 111, 46, 0.14)' },
        border: { color: 'rgba(138, 111, 46, 0.35)' },
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: '#a89d86',
          precision: integerY ? 0 : undefined,
          maxTicksLimit: 5,
          font: { family: FONT_MONO, size: 9.5 },
        },
        grid: { color: 'rgba(138, 111, 46, 0.14)' },
        border: { color: 'rgba(138, 111, 46, 0.35)' },
      },
    },
  };
}

export function MetricsCharts({ history, latest, onExportCsv }: MetricsChartsProps) {
  const labels = useMemo(() => history.map((pt) => `${Math.round(pt.elapsedSec)}s`), [history]);

  const popData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'Life',
          data: history.map((pt) => pt.life),
          borderColor: PALETTE.brass,
          backgroundColor: 'rgba(200, 162, 74, 0.14)',
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.25,
          fill: true,
        },
        {
          label: 'Bonds',
          data: history.map((pt) => pt.bonds),
          borderColor: PALETTE.paper,
          backgroundColor: 'transparent',
          borderWidth: 1.4,
          borderDash: [4, 3],
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: 'Offspring',
          data: history.map((pt) => pt.offspring),
          borderColor: PALETTE.quorum,
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.25,
        },
      ],
    }),
    [history, labels],
  );

  const cellData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'Dividing',
          data: history.map((pt) => pt.dividing),
          borderColor: PALETTE.cobalt,
          backgroundColor: 'rgba(109, 148, 196, 0.1)',
          borderWidth: 1.6,
          pointRadius: 0,
          tension: 0.25,
          fill: true,
        },
        {
          label: 'Quorum',
          data: history.map((pt) => pt.quorum),
          borderColor: PALETTE.quorum,
          borderWidth: 1.6,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: 'Spores',
          data: history.map((pt) => pt.spores),
          borderColor: PALETTE.oxide,
          borderWidth: 1.4,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: 'EPS links',
          data: history.map((pt) => pt.eps),
          borderColor: PALETTE.brass,
          borderDash: [3, 3],
          borderWidth: 1.3,
          pointRadius: 0,
          tension: 0.25,
        },
      ],
    }),
    [history, labels],
  );

  const artData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'Births',
          data: history.map((pt) => pt.offspring),
          borderColor: PALETTE.brass,
          backgroundColor: 'rgba(200, 162, 74, 0.12)',
          borderWidth: 1.7,
          pointRadius: 0,
          tension: 0.2,
          fill: true,
        },
        {
          label: 'Mud events',
          data: history.map((pt) => pt.muds),
          borderColor: PALETTE.graphite,
          borderWidth: 1.6,
          pointRadius: 0,
          tension: 0.2,
        },
        {
          label: 'Oil repels',
          data: history.map((pt) => pt.repels),
          borderColor: PALETTE.oxide,
          borderWidth: 1.6,
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    }),
    [history, labels],
  );

  const faunaData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'Bacilli',
          data: history.map((pt) => pt.bac),
          borderColor: PALETTE.moss,
          borderWidth: 1.7,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: 'Ciliates',
          data: history.map((pt) => pt.cil),
          borderColor: PALETTE.brass,
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: 'Amoebae',
          data: history.map((pt) => pt.amo),
          borderColor: PALETTE.paperMuted,
          borderWidth: 1.4,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: 'Phage',
          data: history.map((pt) => pt.phg),
          borderColor: PALETTE.plum,
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.25,
        },
      ],
    }),
    [history, labels],
  );

  const mediaBarData = useMemo(
    () => ({
      labels: MEDIUM_ORDER.map((m) => m[0].toUpperCase() + m.slice(1)),
      datasets: [
        {
          label: 'Active particles',
          data: MEDIUM_ORDER.map((m) => latest?.mediaCounts[m] ?? 0),
          backgroundColor: MEDIUM_ORDER.map((m) => MEDIUM_COLORS[m]),
          borderColor: '#1c1a16',
          borderWidth: 1,
          borderRadius: 2,
        },
      ],
    }),
    [latest],
  );

  const evoData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'Species masks',
          data: history.map((pt) => pt.speciesCount),
          borderColor: PALETTE.brass,
          backgroundColor: 'rgba(200, 162, 74, 0.12)',
          borderWidth: 1.7,
          pointRadius: 0,
          tension: 0.25,
          fill: true,
        },
        {
          label: 'Fitness ×100',
          data: history.map((pt) => Math.round(pt.meanFitness * 100)),
          borderColor: PALETTE.quorum,
          borderWidth: 1.6,
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: 'Max gen',
          data: history.map((pt) => pt.genMax),
          borderColor: PALETTE.plum,
          borderDash: [4, 3],
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    }),
    [history, labels],
  );

  const golData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'GoL alive cells',
          data: history.map((pt) => pt.golAlive),
          borderColor: PALETTE.moss,
          backgroundColor: 'rgba(140, 166, 117, 0.14)',
          borderWidth: 1.7,
          pointRadius: 0,
          tension: 0.25,
          fill: true,
        },
        {
          label: 'Mutations',
          data: history.map((pt) => pt.mutations),
          borderColor: PALETTE.cobalt,
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.2,
        },
        {
          label: 'Selection deaths',
          data: history.map((pt) => pt.deaths),
          borderColor: PALETTE.oxide,
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    }),
    [history, labels],
  );

  const lineOptions = useMemo(() => makeLineOptions(true), []);
  const barOptions = useMemo<ChartOptions<'bar'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a1712',
          borderColor: PALETTE.brassDim,
          borderWidth: 1,
          titleColor: PALETTE.brass,
          bodyColor: PALETTE.paper,
          titleFont: { family: FONT_MONO, size: 10 },
          bodyFont: { family: FONT_MONO, size: 10 },
        },
      },
      scales: {
        x: {
          ticks: { color: PALETTE.paperMuted, font: { family: FONT_MONO, size: 9.5 } },
          grid: { display: false },
          border: { color: 'rgba(138, 111, 46, 0.35)' },
        },
        y: {
          beginAtZero: true,
          ticks: { color: '#a89d86', precision: 0, font: { family: FONT_MONO, size: 9.5 } },
          grid: { color: 'rgba(138, 111, 46, 0.14)' },
          border: { color: 'rgba(138, 111, 46, 0.35)' },
        },
      },
    }),
    [],
  );

  const stats = [
    { label: 'Life', val: latest?.life ?? 0 },
    { label: 'Bonds', val: latest?.bonds ?? 0 },
    { label: 'Max Gen', val: latest?.genMax ?? 0 },
    { label: 'Species', val: latest?.speciesCount ?? 0 },
    { label: 'Fitness', val: (latest?.meanFitness ?? 0).toFixed(2) },
    { label: 'GoL Alive', val: latest?.golAlive ?? 0 },
    { label: 'Mutations', val: latest?.mutations ?? 0 },
    { label: 'Engine Tick', val: latest?.tick ?? 0 },
  ];

  return (
    <section
      id="telemetry"
      aria-label="Live telemetry dashboard"
      className="border-t border-[#8a6f2e88] bg-[#1c1a16] px-4 py-6 sm:px-6"
    >
      <div className="mx-auto max-w-[1440px] space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#8a6f2e55] pb-3">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#c8a24a]">
              Alchemy 079 · Real-Time Telemetry
            </p>
            <h2 className="mt-1 font-[Georgia,serif] text-xl italic text-[#e8ddc5]">
              Colony, Art Physics &amp; Pond Ecology Monitor
            </h2>
          </div>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={history.length === 0}
            className="gm-btn inline-flex items-center gap-1.5 border-[#c8a24a77] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-[#c8a24a]" />
            Export CSV ({history.length})
          </button>
        </div>

        {/* Live numeric readout strip */}
        <div className="grid grid-cols-2 gap-px border border-[#8a6f2e55] bg-[#8a6f2e44] sm:grid-cols-4 lg:grid-cols-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-[#221f19] px-3 py-2.5">
              <div className="text-[9.5px] uppercase tracking-[0.12em] text-[#b5a990]">{s.label}</div>
              <div className="mt-1 text-[15px] font-semibold tabular-nums text-[#e8ddc5]">{s.val}</div>
            </div>
          ))}
        </div>

        {/* 2x3 Line Charts + Full-width Medium Bar Chart */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article className="border border-[#8a6f2e66] bg-[#221f19] p-3.5">
            <header className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
                Fig. 01 · Body Population &amp; Bonds
              </h3>
              <span className="text-[10px] text-[#b5a990]">Particles, structural edges &amp; births</span>
            </header>
            <div className="h-[220px]">
              <Line data={popData} options={lineOptions} />
            </div>
          </article>

          <article className="border border-[#8a6f2e66] bg-[#221f19] p-3.5">
            <header className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
                Fig. 02 · Cell Cycle &amp; Quorum Field
              </h3>
              <span className="text-[10px] text-[#b5a990]">Mitosis, spores, quorum cells &amp; EPS</span>
            </header>
            <div className="h-[220px]">
              <Line data={cellData} options={lineOptions} />
            </div>
          </article>

          <article className="border border-[#8a6f2e66] bg-[#221f19] p-3.5">
            <header className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
                Fig. 03 · Art Physics Outcomes
              </h3>
              <span className="text-[10px] text-[#b5a990]">Mixed births, mud clashes &amp; oil repels</span>
            </header>
            <div className="h-[220px]">
              <Line data={artData} options={lineOptions} />
            </div>
          </article>

          <article className="border border-[#8a6f2e66] bg-[#221f19] p-3.5">
            <header className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
                Fig. 04 · Pond Food Web Ecology
              </h3>
              <span className="text-[10px] text-[#b5a990]">Bacilli, ciliates, amoebae &amp; phage</span>
            </header>
            <div className="h-[220px]">
              <Line data={faunaData} options={lineOptions} />
            </div>
          </article>

          <article className="border border-[#8a6f2e66] bg-[#221f19] p-3.5">
            <header className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
                Fig. 05 · Evolutionary Fitness &amp; Species
              </h3>
              <span className="text-[10px] text-[#b5a990]">Unique masks, fitness &amp; generation depth</span>
            </header>
            <div className="h-[220px]">
              <Line data={evoData} options={lineOptions} />
            </div>
          </article>

          <article className="border border-[#8a6f2e66] bg-[#221f19] p-3.5">
            <header className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
                Fig. 06 · Life Engine &amp; Turnover
              </h3>
              <span className="text-[10px] text-[#b5a990]">GoL alive cells, mutations &amp; culling</span>
            </header>
            <div className="h-[220px]">
              <Line data={golData} options={lineOptions} />
            </div>
          </article>
        </div>

        <article className="border border-[#8a6f2e66] bg-[#221f19] p-3.5">
          <header className="mb-2 flex items-baseline justify-between">
            <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#c8a24a]">
              Fig. 07 · Active Medium Composition
            </h3>
            <span className="text-[10px] text-[#b5a990]">
              Live pigment distribution across the six art media
            </span>
          </header>
          <div className="h-[190px]">
            <Bar data={mediaBarData} options={barOptions} />
          </div>
        </article>
      </div>
    </section>
  );
}
