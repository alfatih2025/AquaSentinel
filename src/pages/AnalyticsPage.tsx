import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, Download } from 'lucide-react';
import type { HistoricalRecord, TimeRangeOption } from '../types/water';
import { generateCsvExport, roundTo } from '../utils/waterAnalysis';

interface AnalyticsPageProps {
  records: HistoricalRecord[];
  onExportSuccess: (count: number) => void;
}

export function AnalyticsPage({ records, onExportSuccess }: AnalyticsPageProps) {
  const [range, setRange] = useState<TimeRangeOption>('7d');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));

  const filteredRecords = useMemo(() => {
    const now = Date.now();
    if (range === '24h') {
      const cutoff = now - 24 * 60 * 60 * 1000;
      return records.filter((r) => new Date(r.timestamp).getTime() >= cutoff);
    }
    if (range === '7d') {
      const cutoff = now - 7 * 24 * 60 * 60 * 1000;
      return records.filter((r) => new Date(r.timestamp).getTime() >= cutoff);
    }
    if (range === '30d') {
      const cutoff = now - 30 * 24 * 60 * 60 * 1000;
      return records.filter((r) => new Date(r.timestamp).getTime() >= cutoff);
    }
    const startMs = new Date(`${customStart}T00:00:00`).getTime();
    const endMs = new Date(`${customEnd}T23:59:59`).getTime();
    return records.filter((r) => {
      const t = new Date(r.timestamp).getTime();
      return t >= startMs && t <= endMs;
    });
  }, [records, range, customStart, customEnd]);

  const chartSeries = useMemo(
    () =>
      filteredRecords.map((r) => ({
        label:
          range === '24h'
            ? new Date(r.timestamp).toLocaleTimeString('id-ID', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit',
              })
            : new Date(r.timestamp).toLocaleDateString('id-ID', {
                month: 'short',
                day: 'numeric',
              }),
        inletTurbidity: r.inletTurbidity,
        outletTurbidity: r.outletTurbidity,
        outletPh: r.outletPh,
        outletTds: r.outletTds,
        temperatureC: r.temperatureC,
        efficiencyPct: r.efficiencyPct,
      })),
    [filteredRecords, range]
  );

  const summary = useMemo(() => {
    if (filteredRecords.length === 0) {
      return { avgEfficiency: 0, avgOutletTurb: 0, avgPh: 0, avgTds: 0 };
    }
    const n = filteredRecords.length;
    return {
      avgEfficiency: roundTo(
        filteredRecords.reduce((s, r) => s + r.efficiencyPct, 0) / n,
        1
      ),
      avgOutletTurb: roundTo(
        filteredRecords.reduce((s, r) => s + r.outletTurbidity, 0) / n,
        2
      ),
      avgPh: roundTo(filteredRecords.reduce((s, r) => s + r.outletPh, 0) / n, 2),
      avgTds: Math.round(filteredRecords.reduce((s, r) => s + r.outletTds, 0) / n),
    };
  }, [filteredRecords]);

  const handleExportCsv = () => {
    const csv = generateCsvExport(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aquasentinel-analitik-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExportSuccess(filteredRecords.length);
  };

  return (
    <div className="space-y-6">
      {/* Header & Range Controls */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#071B35] dark:text-white">
            Analitik Kualitas Air
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Tren historis, kurva efisiensi filtrasi, dan ekspor dataset CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-[#0B1D36]"
            role="group"
            aria-label="Rentang waktu analitik"
          >
            {(
              [
                { id: '24h', label: '24 Jam Terakhir' },
                { id: '7d', label: '7 Hari Terakhir' },
                { id: '30d', label: '30 Hari Terakhir' },
                { id: 'custom', label: 'Rentang Kustom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  range === opt.id
                    ? 'bg-[#0875C9] text-white'
                    : 'text-slate-600 hover:text-[#071B35] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRecords.length === 0}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#071B35] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0d2c54] disabled:opacity-50 dark:bg-[#0875C9] dark:hover:bg-[#0663AB]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor CSV ({filteredRecords.length})</span>
          </button>
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center gap-2 font-semibold text-[#071B35] dark:text-white">
            <Calendar className="h-4 w-4 text-[#0875C9]" />
            <span>Rentang Tanggal Kustom</span>
          </div>
          <label className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Dari</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-lg border border-slate-200 bg-[#F3F8FC] px-2.5 py-1.5 font-mono text-xs text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Sampai</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-lg border border-slate-200 bg-[#F3F8FC] px-2.5 py-1.5 font-mono text-xs text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1D36]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata Efisiensi Kekeruhan</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0875C9] dark:text-[#20C5E8]">
            {summary.avgEfficiency.toFixed(1)}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1D36]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata Kekeruhan Outlet</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#071B35] dark:text-white">
            {summary.avgOutletTurb.toFixed(2)} <span className="text-xs font-normal text-slate-400">NTU</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1D36]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata pH Outlet</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#071B35] dark:text-white">
            {summary.avgPh.toFixed(2)} <span className="text-xs font-normal text-slate-400">pH</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1D36]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata TDS Outlet (EC)</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#071B35] dark:text-white">
            {summary.avgTds} <span className="text-xs font-normal text-slate-400">ppm</span>
          </p>
        </div>
      </div>

      {chartSeries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#0B1D36]">
          <p className="text-sm font-semibold text-[#071B35] dark:text-white">
            Tidak ada catatan telemetri pada rentang tanggal yang dipilih
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sesuaikan rentang tanggal kustom atau pilih 30 Hari Terakhir untuk memeriksa sampel yang tercatat.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Turbidity Comparison */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1D36]">
            <h2 className="mb-3 text-sm font-bold text-[#071B35] dark:text-white">
              Perbandingan Kekeruhan (Inlet vs. Outlet NTU)
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="inletTurbidity" name="Inlet NTU" stroke="#0875C9" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="outletTurbidity" name="Outlet NTU" stroke="#20C5E8" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Filtration Efficiency */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1D36]">
            <h2 className="mb-3 text-sm font-bold text-[#071B35] dark:text-white">
              Efisiensi Penurunan Kekeruhan Filtrasi (%)
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="efficiencyPct" name="Efisiensi (%)" stroke="#10B981" fill="#10B981" fillOpacity={0.18} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. pH Trend */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1D36]">
            <h2 className="mb-3 text-sm font-bold text-[#071B35] dark:text-white">
              Tren pH Outlet
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[5.5, 9]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="outletPh" name="pH Outlet" stroke="#0875C9" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. TDS & Temperature Trend */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1D36]">
            <h2 className="mb-3 text-sm font-bold text-[#071B35] dark:text-white">
              Tren TDS (ppm) & Suhu (°C)
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line yAxisId="left" type="monotone" dataKey="outletTds" name="TDS (ppm)" stroke="#20C5E8" strokeWidth={2} dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="temperatureC" name="Suhu (°C)" stroke="#F59E0B" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
