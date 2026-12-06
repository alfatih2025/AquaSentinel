import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Info,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { AnalysisResult, OperationMode } from '../types/water';
import { SkeletonAnalysis } from '../components/common/SkeletonCard';

interface AIIntelligencePageProps {
  analysis: AnalysisResult;
  isAnalyzing: boolean;
  geminiAvailable: boolean;
  analysisNotice: string | null;
  operationMode: OperationMode;
  simulatedAnomalyMode: boolean;
  onToggleSimulatedAnomaly: () => void;
  onRunAnalysis: (mode: 'gemini' | 'rule-based') => void;
}

export function AIIntelligencePage({
  analysis,
  isAnalyzing,
  geminiAvailable,
  analysisNotice,
  operationMode,
  simulatedAnomalyMode,
  onToggleSimulatedAnomaly,
  onRunAnalysis,
}: AIIntelligencePageProps) {
  const originLabel =
    analysis.origin === 'ai-powered'
      ? 'Analisis Bertenaga AI'
      : analysis.origin === 'simulated'
        ? 'Analisis Simulasi'
        : 'Analisis Berbasis Aturan';

  const originStyle =
    analysis.origin === 'ai-powered'
      ? 'border-cyan-200 bg-cyan-50 text-[#0875C9] dark:border-cyan-800/60 dark:bg-cyan-950/40 dark:text-[#20C5E8]'
      : analysis.origin === 'simulated'
        ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
        : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-md border px-2.5 py-0.5 font-semibold ${originStyle}`}>
              {originLabel}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {analysis.modelLabel}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
              Dibuat {new Date(analysis.generatedAt).toLocaleTimeString('id-ID', { hour12: false })}
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#071B35] dark:text-white">
            Kecerdasan AI & Diagnostik
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Interpretasi terstruktur kualitas air, evaluasi kinerja filter, dan deteksi anomali.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => onRunAnalysis('gemini')}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#0875C9] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0663AB] disabled:opacity-60"
          >
            {isAnalyzing ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {isAnalyzing
                ? 'Menganalisis Telemetri...'
                : geminiAvailable
                  ? 'Analisis dengan Gemini AI'
                  : 'Jalankan Analisis AI (Cadangan Otomatis)'}
            </span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => onRunAnalysis('rule-based')}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#071B35] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1D36] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>Jalankan Analisis Berbasis Aturan</span>
          </button>

          {operationMode === 'simulation' && (
            <button
              type="button"
              onClick={onToggleSimulatedAnomaly}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                simulatedAnomalyMode
                  ? 'border-red-300 bg-red-50 text-[#EF4444] dark:border-red-800 dark:bg-red-950/40'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1D36] dark:text-slate-200'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>{simulatedAnomalyMode ? 'Hapus Anomali Uji' : 'Simulasikan Anomali Uji'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Transparency Notice when Gemini API is unavailable or fallback occurred */}
      {(analysisNotice || !geminiAvailable) && (
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0B1D36] dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0875C9] dark:text-[#20C5E8]" />
          <div>
            <p className="font-semibold text-[#071B35] dark:text-white">
              Pelabelan Mesin Analisis Transparan
            </p>
            <p className="mt-0.5 leading-relaxed">
              {analysisNotice ??
                'Kunci API Gemini langsung belum terdeteksi di server saat ini, atau Anda sedang melihat diagnostik deterministik. AquaSentinel AI tidak pernah memalsukan prediksi AI dan membedakan secara tegas hasil bertenaga AI dari diagnostik Berbasis Aturan maupun Simulasi.'}
            </p>
          </div>
        </div>
      )}

      {isAnalyzing ? (
        <SkeletonAnalysis />
      ) : (
        <>
      {/* A. AI WATER QUALITY ANALYSIS */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <BrainCircuit className="h-5 w-5 text-[#0875C9] dark:text-[#20C5E8]" />
          <div>
            <h2 className="text-base font-bold text-[#071B35] dark:text-white">
              Analisis Kualitas Air & Delta
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluasi inlet vs. outlet untuk kekeruhan, pH, estimasi TDS berbasis EC, dan suhu
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-5">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Ringkasan Analisis Keseluruhan
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#071B35] dark:text-slate-100">
              {analysis.overallAnalysis}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Observasi Kualitas Air
              </h3>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {analysis.waterQualityObservations.map((obs, idx) => (
                  <li key={idx} className="rounded-lg bg-[#F3F8FC] p-3 dark:bg-slate-900/70">
                    {obs}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Kinerja Filtrasi
              </h3>
              <div className="mt-2 space-y-2.5 rounded-lg bg-[#F3F8FC] p-4 text-xs leading-relaxed text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                <p className="font-semibold text-[#071B35] dark:text-white">
                  {analysis.filtrationPerformance.summary}
                </p>
                <p>{analysis.filtrationPerformance.outletTrendAssessment}</p>
                <p>{analysis.filtrationPerformance.flowAndDurationNote}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. FILTER PERFORMANCE ANALYSIS & C. ANOMALY DETECTION */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* B. Filter Performance Analysis */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <h2 className="text-base font-bold text-[#071B35] dark:text-white">
            Analisis Performa Filter
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Heuristik kondisi per tahap berdasarkan kekeruhan outlet, laju aliran, durasi pakai, dan ΔP
          </p>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {analysis.filterPerformanceAnalysis.map((line, i) => (
              <li
                key={i}
                className="rounded-lg border border-slate-100 bg-[#F3F8FC]/60 p-3 dark:border-slate-800 dark:bg-slate-900/60"
              >
                {line}
              </li>
            ))}
          </ul>
        </section>

        {/* C. Anomaly Detection */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#071B35] dark:text-white">
                Deteksi Anomali
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Memantau drop sensor, nilai tidak wajar, penurunan aliran, dan ketidaksesuaian pompa
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
              {analysis.anomalies.length} terdeteksi
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {analysis.anomalies.length === 0 ? (
              <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                <div>
                  <p className="font-semibold">Tidak Ada Anomali Telemetri Terdeteksi</p>
                  <p className="mt-0.5">
                    Seluruh kanal sensor, aliran volumetrik, kekeruhan outlet, dan status aktuator
                    pompa berada dalam rentang operasional normal.
                  </p>
                </div>
              </div>
            ) : (
              analysis.anomalies.map((anom) => (
                <div
                  key={anom.id}
                  className={`rounded-lg border p-3.5 text-xs ${
                    anom.severity === 'critical'
                      ? 'border-red-200 bg-red-50/80 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200'
                      : 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {anom.title}
                    </span>
                    <span className="font-mono text-[10px] uppercase">{anom.code}</span>
                  </div>
                  <p className="mt-1 leading-relaxed">{anom.description}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* D. RECOMMENDATIONS & SCIENTIFIC CONSTRAINTS */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
        <h2 className="text-base font-bold text-[#071B35] dark:text-white">
          Rekomendasi Teknik & Perawatan
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-200">
          {analysis.recommendations.map((rec, i) => (
            <li key={i}>{rec}</li>
          ))}
        </ul>

        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#071B35] dark:text-slate-100">
            <FlaskConical className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
            <span>Batasan Ilmiah & Keterbatasan Pengukuran</span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-500 dark:text-slate-400">
            {analysis.scientificNotes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
