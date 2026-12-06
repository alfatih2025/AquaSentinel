import { useState } from 'react';
import {
  Activity,
  Droplets,
  Gauge,
  Play,
  Sliders,
  Square,
  Waves,
  Zap,
} from 'lucide-react';
import type { ControlMode, FiltrationStage, OperationMode, SensorSnapshot } from '../types/water';
import { ScientificDisclaimer } from '../components/common/ScientificDisclaimer';

interface FiltrationSystemPageProps {
  stages: FiltrationStage[];
  snapshot: SensorSnapshot;
  pumpRunning: boolean;
  controlMode: ControlMode;
  operationMode: OperationMode;
  surgeActive: boolean;
  onStartFiltration: () => void;
  onRequestStopFiltration: () => void;
  onChangeControlMode: (mode: ControlMode) => void;
  onToggleSurge: () => void;
}

export function FiltrationSystemPage({
  stages,
  snapshot,
  pumpRunning,
  controlMode,
  operationMode,
  surgeActive,
  onStartFiltration,
  onRequestStopFiltration,
  onChangeControlMode,
  onToggleSurge,
}: FiltrationSystemPageProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>(stages[0]?.id ?? 'stage-1');
  const selectedStage = stages.find((s) => s.id === selectedStageId) ?? stages[0];

  const statusColor = (status: FiltrationStage['status']) => {
    if (status === 'optimal') return 'text-[#10B981] bg-emerald-50 dark:bg-emerald-950/40';
    if (status === 'fair') return 'text-[#F59E0B] bg-amber-50 dark:bg-amber-950/40';
    return 'text-[#EF4444] bg-red-50 dark:bg-red-950/40';
  };

  const statusLabel = (status: FiltrationStage['status']) => {
    if (status === 'optimal') return 'Optimal';
    if (status === 'fair') return 'Cukup';
    return 'Perlu Perhatian';
  };

  const controlModeLabel = controlMode === 'automatic' ? 'Otomatis' : 'Manual';

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0875C9] dark:text-[#20C5E8]">
            <span>
              {operationMode === 'simulation'
                ? 'KONTROL SIMULASI AKTIF'
                : 'KONTROL AKTUATOR ESP32 LANGSUNG'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono uppercase">MODE {controlModeLabel}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#071B35] dark:text-white">
            Sistem Filtrasi Empat Tahap
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Skema aliran hidrolik interaktif, diagnostik media tiap tahap, dan kontrol pompa DC.
          </p>
        </div>

        {/* Control Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onStartFiltration}
            disabled={pumpRunning}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Mulai Filtrasi</span>
          </button>

          <button
            type="button"
            onClick={onRequestStopFiltration}
            disabled={!pumpRunning}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Square className="h-3.5 w-3.5" />
            <span>Hentikan Filtrasi</span>
          </button>

          <div
            className="flex items-center rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-[#0B1D36]"
            role="group"
            aria-label="Mode kontrol filtrasi"
          >
            <button
              type="button"
              onClick={() => onChangeControlMode('automatic')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                controlMode === 'automatic'
                  ? 'bg-[#0875C9] text-white'
                  : 'text-slate-600 hover:text-[#071B35] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Mode Otomatis
            </button>
            <button
              type="button"
              onClick={() => onChangeControlMode('manual')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                controlMode === 'manual'
                  ? 'bg-[#0875C9] text-white'
                  : 'text-slate-600 hover:text-[#071B35] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Mode Manual
            </button>
          </div>

          {operationMode === 'simulation' && (
            <button
              type="button"
              onClick={onToggleSurge}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                surgeActive
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1D36] dark:text-slate-200'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{surgeActive ? 'Hentikan Lonjakan Inlet' : 'Simulasikan Lonjakan Kekeruhan'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Hydraulic Flow Pipeline */}
      <section
        aria-label="Diagram alir filtrasi empat tahap"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#071B35] dark:text-white">
            <Activity className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
            <span>Diagram Aliran Hidrolik Interaktif</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span>
              Debit: <strong className="text-[#071B35] dark:text-white">{snapshot.flowRateLpm.toFixed(2)} L/mnt</strong>
            </span>
            <span>
              Tekanan: <strong className="text-[#071B35] dark:text-white">{snapshot.pressureKpa.toFixed(1)} kPa</strong>
            </span>
            <span className={pumpRunning ? 'font-semibold text-[#10B981]' : 'font-semibold text-[#F59E0B]'}>
              {pumpRunning ? 'ALIRAN AKTIF' : 'ALIRAN DIJEDA'}
            </span>
          </div>
        </div>

        {/* Animated Pipe & Nodes Pipeline (Desktop Horizontal / Mobile Vertical) */}
        <div className="relative overflow-x-auto pb-2">
          <div className="flex min-w-0 flex-col items-stretch gap-3 lg:min-w-[960px] lg:flex-row lg:items-stretch lg:gap-0">
            {/* Inlet Node */}
            <div className="flex shrink-0 flex-col justify-between rounded-xl border border-slate-200 bg-[#F3F8FC] p-3.5 lg:w-36 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0875C9]">
                  Aliran Inlet
                </span>
                <Waves className="h-4 w-4 text-[#0875C9]" />
              </div>
              <div>
                <p className="mt-2 font-mono text-lg font-bold text-[#071B35] tabular-nums dark:text-white">
                  {snapshot.inlet.turbidityNtu.toFixed(1)} NTU
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Masukan Pompa DC</p>
              </div>
            </div>

            {stages.map((stage) => {
              const isSelected = stage.id === selectedStage.id;
              return (
                <div key={stage.id} className="flex flex-col items-center lg:flex-1 lg:flex-row lg:items-stretch">
                  {/* Connecting Animated Pipe */}
                  <div className="flex h-8 w-8 items-center justify-center self-center lg:h-10 lg:w-9 lg:shrink-0">
                    <svg
                      viewBox="0 0 48 24"
                      className="h-6 w-8 rotate-90 lg:h-6 lg:w-9 lg:rotate-0"
                      aria-hidden="true"
                    >
                      <line
                        x1="0"
                        y1="12"
                        x2="48"
                        y2="12"
                        stroke="#CBD5E1"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <line
                        x1="0"
                        y1="12"
                        x2="48"
                        y2="12"
                        stroke={pumpRunning ? '#20C5E8' : '#94A3B8'}
                        strokeWidth="3"
                        strokeDasharray="6 6"
                        className={pumpRunning ? 'animate-pipe-flow' : ''}
                      />
                      {pumpRunning && (
                        <circle r="3" cy="12" fill="#0875C9">
                          <animate
                            attributeName="cx"
                            from="4"
                            to="44"
                            dur="1.1s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      )}
                    </svg>
                  </div>

                  {/* Stage Card */}
                  <button
                    type="button"
                    onClick={() => setSelectedStageId(stage.id)}
                    className={`flex min-h-[158px] w-full flex-col justify-between rounded-xl border p-3.5 text-left transition-all lg:flex-1 ${
                      isSelected
                        ? 'border-[#0875C9] bg-[#F3F8FC] ring-2 ring-[#0875C9]/20 dark:border-[#20C5E8] dark:bg-slate-900'
                        : 'border-slate-200 bg-white hover:border-[#0875C9]/50 dark:border-slate-700 dark:bg-slate-900/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#0875C9] dark:text-[#20C5E8]">
                          TAHAP {stage.stageNumber}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${statusColor(
                            stage.status
                          )}`}
                        >
                          {statusLabel(stage.status)}
                        </span>
                      </div>

                      <p className="mt-1.5 whitespace-nowrap text-sm font-bold text-[#071B35] dark:text-white">
                        {stage.shortTitle}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {stage.media.join(' · ')}
                      </p>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">Kondisi</span>
                        <span className="font-mono font-semibold tabular-nums text-[#071B35] dark:text-slate-100">
                          {stage.conditionPct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className={`h-full rounded-full transition-all ${
                            stage.conditionPct >= 75
                              ? 'bg-[#10B981]'
                              : stage.conditionPct >= 55
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#EF4444]'
                          }`}
                          style={{ width: `${stage.conditionPct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 font-mono text-[10px] text-slate-400 tabular-nums">
                        {stage.estimatedUsageHours} jam / {stage.maxRecommendedHours} jam est.
                      </p>
                    </div>
                  </button>
                </div>
              );
            })}

            {/* Final Pipe to Filtered Water Tank */}
            <div className="flex h-8 w-8 items-center justify-center self-center lg:h-10 lg:w-9 lg:shrink-0">
              <svg
                viewBox="0 0 48 24"
                className="h-6 w-8 rotate-90 lg:h-6 lg:w-9 lg:rotate-0"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1="12"
                  x2="48"
                  y2="12"
                  stroke="#CBD5E1"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <line
                  x1="0"
                  y1="12"
                  x2="48"
                  y2="12"
                  stroke={pumpRunning ? '#10B981' : '#94A3B8'}
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  className={pumpRunning ? 'animate-pipe-flow' : ''}
                />
                {pumpRunning && (
                  <circle r="3" cy="12" fill="#10B981">
                    <animate
                      attributeName="cx"
                      from="4"
                      to="44"
                      dur="1.1s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </svg>
            </div>

            {/* Filtered Water Tank */}
            <div className="flex shrink-0 flex-col justify-between rounded-xl border border-[#20C5E8]/40 bg-gradient-to-b from-[#F3F8FC] to-cyan-50/70 p-3.5 lg:w-40 dark:border-[#20C5E8]/30 dark:from-slate-900 dark:to-cyan-950/30">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                  Tangki Air Bersih
                </span>
                <Droplets className="h-4 w-4 text-[#20C5E8]" />
              </div>
              <div>
                <p className="mt-2 font-mono text-lg font-bold text-[#071B35] tabular-nums dark:text-white">
                  {snapshot.outlet.turbidityNtu.toFixed(2)} NTU
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  pH {snapshot.outlet.ph.toFixed(2)} · {Math.round(snapshot.outlet.tdsPpm)} ppm
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Stage Inspector + All 4 Stages Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Selected Stage Inspector */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <span className="font-mono text-xs font-semibold text-[#0875C9] dark:text-[#20C5E8]">
                {selectedStage.name}
              </span>
              <h2 className="mt-0.5 text-lg font-bold text-[#071B35] dark:text-white">
                Spesifikasi Tahap {selectedStage.stageNumber}: {selectedStage.shortTitle}
              </h2>
            </div>
            <span
              className={`rounded px-2.5 py-1 text-xs font-semibold uppercase ${statusColor(
                selectedStage.status
              )}`}
            >
              {statusLabel(selectedStage.status)}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Media Filtrasi
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm font-medium text-[#071B35] dark:text-slate-100">
                {selectedStage.media.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Fungsi Utama
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedStage.functionDescription}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Indeks Kondisi</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#071B35] dark:text-white">
                {selectedStage.conditionPct}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Durasi Pemakaian</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#071B35] dark:text-white">
                {selectedStage.estimatedUsageHours} jam
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">ΔP Tahap (Est.)</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#071B35] dark:text-white">
                {selectedStage.differentialPressureKpa.toFixed(1)} kPa
              </p>
            </div>
          </div>
        </section>

        {/* Pump & Mode Telemetry Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold text-[#071B35] dark:text-white">
              Telemetri Aktuator & Kontrol
            </h2>
            <Sliders className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Mode Kontrol</span>
              <span className="font-mono font-semibold uppercase text-[#071B35] dark:text-slate-100">
                {controlModeLabel}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Status Pompa DC</span>
              <span
                className={`font-mono font-semibold ${
                  pumpRunning ? 'text-[#10B981]' : 'text-[#F59E0B]'
                }`}
              >
                {pumpRunning ? 'BERJALAN' : 'BERHENTI'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Mode Eksekusi</span>
              <span className="font-mono font-semibold text-[#071B35] dark:text-slate-100">
                {operationMode === 'simulation' ? 'SIMULASI' : 'MQTT LANGSUNG'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Laju Aliran</span>
              <span className="font-mono font-semibold tabular-nums text-[#071B35] dark:text-slate-100">
                {snapshot.flowRateLpm.toFixed(2)} L/mnt
              </span>
            </div>
          </div>

          <div className="mt-4 rounded-lg bg-[#F3F8FC] p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-900 dark:text-slate-300">
            <div className="flex items-center gap-1.5 font-semibold text-[#071B35] dark:text-white">
              <Gauge className="h-3.5 w-3.5 text-[#0875C9]" />
              <span>Pengaman Interlock Aktif</span>
            </div>
            <p className="mt-1">
              Menghentikan pompa DC memerlukan konfirmasi operator secara eksplisit untuk mencegah
              kondisi pompa berjalan kering (dry-run) atau gangguan siklus yang tidak disengaja.
            </p>
          </div>
        </section>
      </div>

      <ScientificDisclaimer compact />
    </div>
  );
}
