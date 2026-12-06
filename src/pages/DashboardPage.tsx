import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Droplets,
  Gauge,
  Power,
  ShieldAlert,
  Thermometer,
  Waves,
} from 'lucide-react';
import type {
  FiltrationStage,
  HistoricalRecord,
  HistoryLogEntry,
  MqttConnectionStatus,
  NavPage,
  OperationMode,
  SensorSnapshot,
} from '../types/water';
import {
  calculateTurbidityEfficiency,
  classifyPh,
  classifyTds,
  classifyTurbidity,
} from '../utils/waterAnalysis';
import { ScientificDisclaimer } from '../components/common/ScientificDisclaimer';

interface DashboardPageProps {
  snapshot: SensorSnapshot;
  liveSeries: HistoricalRecord[];
  stages: FiltrationStage[];
  historyLogs: HistoryLogEntry[];
  operationMode: OperationMode;
  mqttStatus: MqttConnectionStatus;
  liveAwaitingPacket: boolean;
  onNavigate: (page: NavPage) => void;
}

export function DashboardPage({
  snapshot,
  liveSeries,
  stages,
  historyLogs,
  operationMode,
  mqttStatus,
  liveAwaitingPacket,
  onNavigate,
}: DashboardPageProps) {
  const turbClass = classifyTurbidity(snapshot.outlet.turbidityNtu);
  const phClass = classifyPh(snapshot.outlet.ph);
  const tdsClass = classifyTds(snapshot.outlet.tdsPpm);
  const efficiency = calculateTurbidityEfficiency(
    snapshot.inlet.turbidityNtu,
    snapshot.outlet.turbidityNtu
  );

  const avgFilterHealth = Math.round(
    stages.reduce((sum, s) => sum + s.conditionPct, 0) / Math.max(1, stages.length)
  );

  const comparisonData = [
    {
      parameter: 'Kekeruhan (NTU)',
      Inlet: snapshot.inlet.turbidityNtu,
      Outlet: snapshot.outlet.turbidityNtu,
    },
    {
      parameter: 'pH (×1)',
      Inlet: snapshot.inlet.ph,
      Outlet: snapshot.outlet.ph,
    },
    {
      parameter: 'TDS (×10 ppm)',
      Inlet: Number((snapshot.inlet.tdsPpm / 10).toFixed(1)),
      Outlet: Number((snapshot.outlet.tdsPpm / 10).toFixed(1)),
    },
    {
      parameter: 'Suhu (°C)',
      Inlet: snapshot.inlet.temperatureC,
      Outlet: snapshot.outlet.temperatureC,
    },
  ];

  const timeSeriesData = liveSeries.map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString('id-ID', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    }),
    inletTurbidity: r.inletTurbidity,
    outletTurbidity: r.outletTurbidity,
    ph: r.outletPh,
    tdsScaled: Number((r.outletTds / 50).toFixed(2)),
    temp: r.temperatureC,
  }));

  const toneBadgeClass = (tone: 'nominal' | 'warning' | 'critical') => {
    if (tone === 'nominal') {
      return 'text-[#10B981] bg-emerald-50 dark:bg-emerald-950/40';
    }
    if (tone === 'warning') {
      return 'text-[#F59E0B] bg-amber-50 dark:bg-amber-950/40';
    }
    return 'text-[#EF4444] bg-red-50 dark:bg-red-950/40';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-[#0875C9] dark:text-[#20C5E8]">
              {operationMode === 'simulation' ? 'MODE SIMULASI' : 'MODE LANGSUNG'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Pembaruan terakhir {new Date(snapshot.timestamp).toLocaleTimeString('id-ID', { hour12: false })}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#071B35] sm:text-3xl dark:text-white">
            Dasbor Intelijen Air
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Pantau, analisis, dan optimalkan kinerja filtrasi air dengan teknologi AIoT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('filtration')}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#0875C9] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0663AB]"
          >
            <span>Kontrol Filtrasi</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('intelligence')}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#071B35] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1D36] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <span>Jalankan Analisis AI</span>
          </button>
        </div>
      </div>

      {/* Live Mode Waiting Banner */}
      {operationMode === 'live' && (mqttStatus !== 'connected' || liveAwaitingPacket) && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center dark:border-amber-800/60 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
            <div className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              <p className="font-semibold">
                {mqttStatus !== 'connected'
                  ? 'Mode Langsung Aktif — Broker MQTT ESP32 Belum Terhubung'
                  : 'Terhubung ke Broker — Menunggu Paket Telemetri ESP32'}
              </p>
              <p className="mt-0.5">
                Mode Langsung tidak pernah menampilkan angka sensor palsu. Hubungkan broker MQTT
                WebSocket Anda di Pengelolaan Perangkat atau beralih ke Mode Simulasi untuk telemetri demonstrasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('devices')}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#071B35] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0d2a52]"
          >
            Konfigurasi MQTT
          </button>
        </div>
      )}

      {/* Four Primary Parameter Cards */}
      <section aria-label="Parameter utama kualitas air" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Turbidity */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Kekeruhan (Turbidity)
            </span>
            <Waves className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-bold text-[#071B35] tabular-nums dark:text-white">
              {snapshot.outlet.turbidityNtu.toFixed(2)}
            </span>
            <span className="font-mono text-xs font-medium text-slate-400">NTU (Outlet)</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
              Inlet: {snapshot.inlet.turbidityNtu.toFixed(2)} NTU
            </span>
            <span className={`rounded px-2 py-0.5 font-semibold ${toneBadgeClass(turbClass.tone)}`}>
              {turbClass.label}
            </span>
          </div>
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            Penurunan: <strong className="font-mono tabular-nums">{efficiency.toFixed(1)}%</strong>{' '}
            hamburan optik berkurang.
          </p>
        </div>

        {/* 2. pH */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tingkat pH
            </span>
            <Droplets className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-bold text-[#071B35] tabular-nums dark:text-white">
              {snapshot.outlet.ph.toFixed(2)}
            </span>
            <span className="font-mono text-xs font-medium text-slate-400">pH</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
              Inlet: {snapshot.inlet.ph.toFixed(2)} pH
            </span>
            <span className={`rounded px-2 py-0.5 font-semibold ${toneBadgeClass(phClass.tone)}`}>
              {phClass.label}
            </span>
          </div>
          {/* Visual 0-14 pH bar */}
          <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-red-400 via-emerald-400 to-blue-500">
              <div
                className="h-full w-1.5 rounded-full bg-[#071B35] ring-2 ring-white dark:bg-white"
                style={{
                  marginLeft: `calc(${Math.min(100, Math.max(0, (snapshot.outlet.ph / 14) * 100))}% - 3px)`,
                }}
              />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
              <span>Asam (0)</span>
              <span>Netral (7)</span>
              <span>Basa (14)</span>
            </div>
          </div>
        </div>

        {/* 3. TDS */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              TDS (Estimasi EC)
            </span>
            <Gauge className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-bold text-[#071B35] tabular-nums dark:text-white">
              {Math.round(snapshot.outlet.tdsPpm)}
            </span>
            <span className="font-mono text-xs font-medium text-slate-400">ppm</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
              Inlet: {Math.round(snapshot.inlet.tdsPpm)} ppm
            </span>
            <span className={`rounded px-2 py-0.5 font-semibold ${toneBadgeClass(tdsClass.tone)}`}>
              {tdsClass.label}
            </span>
          </div>
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            Diturunkan dari probe konduktivitas; mengestimasi total ion terlarut saja.
          </p>
        </div>

        {/* 4. Temperature */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Suhu Air
            </span>
            <Thermometer className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-bold text-[#071B35] tabular-nums dark:text-white">
              {snapshot.outlet.temperatureC.toFixed(1)}
            </span>
            <span className="font-mono text-xs font-medium text-slate-400">°C</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
              Inlet: {snapshot.inlet.temperatureC.toFixed(1)} °C
            </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              DS18B20
            </span>
          </div>
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            Digunakan untuk kompensasi suhu pada pembacaan pH dan EC/TDS.
          </p>
        </div>
      </section>

      {/* Main Charts Row */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Before vs After Filtration Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#071B35] dark:text-white">
                Kualitas Air Sebelum vs. Sesudah Filtrasi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perbandingan langsung parameter inlet vs. outlet ({snapshot.source === 'simulation' ? 'SIMULASI' : 'LANGSUNG'})
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0875C9] tabular-nums dark:text-[#20C5E8]">
              η = {efficiency.toFixed(1)}%
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="parameter" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Inlet" name="Air Inlet" fill="#0875C9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Outlet" name="Air Outlet" fill="#20C5E8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Parameter Trend Over Time */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#071B35] dark:text-white">
                Tren Parameter Real-Time
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kekeruhan Inlet/Outlet (NTU) & pH Outlet pada interval sampling terbaru
              </p>
            </div>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              n = {timeSeriesData.length}
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeriesData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="inletTurbidity"
                  name="Kekeruhan Inlet (NTU)"
                  stroke="#0875C9"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="outletTurbidity"
                  name="Kekeruhan Outlet (NTU)"
                  stroke="#20C5E8"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="ph"
                  name="pH Outlet"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Operational Status & Recent System Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Device, Pump & Filter Health Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <h2 className="text-base font-semibold text-[#071B35] dark:text-white">
            Kesiapan Perangkat Keras & Filtrasi
          </h2>
          <div className="mt-4 space-y-3.5 text-sm">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Activity className="h-4 w-4 shrink-0 text-[#0875C9] dark:text-[#20C5E8]" />
                <span className="whitespace-nowrap">Koneksi Perangkat</span>
              </div>
              <span className="whitespace-nowrap font-mono text-xs font-semibold text-[#071B35] dark:text-slate-100">
                {operationMode === 'simulation'
                  ? 'SIMULASI (ESP32-AQSN-01)'
                  : mqttStatus === 'connected'
                    ? 'TERHUBUNG (MQTT)'
                    : 'TERPUTUS'}
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                <Power className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
                <span>Pompa Air DC</span>
              </div>
              <span
                className={`rounded px-2 py-0.5 font-mono text-xs font-semibold ${
                  snapshot.pumpRunning
                    ? 'bg-emerald-50 text-[#10B981] dark:bg-emerald-950/40'
                    : 'bg-amber-50 text-[#F59E0B] dark:bg-amber-950/40'
                }`}
              >
                {snapshot.pumpRunning ? `BERJALAN · ${snapshot.flowRateLpm.toFixed(2)} L/mnt` : 'BERHENTI'}
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-300">Indeks Kesehatan Filter</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#071B35] dark:text-slate-100">
                Rata-rata {avgFilterHealth}% ({stages.filter((s) => s.status === 'optimal').length}/4 Optimal)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">Pembaruan Data Terakhir</span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {new Date(snapshot.timestamp).toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>

        {/* System Activity Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#071B35] dark:text-white">
              Aktivitas Sistem Terkini
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#0875C9] hover:underline dark:text-[#20C5E8]"
            >
              Lihat Riwayat Lengkap
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {historyLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-1 py-2.5 text-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#071B35] dark:text-slate-100">
                    {log.analysisSummary}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {log.notificationMessage} · Pompa {log.pumpStatus === 'Running' ? 'Berjalan' : 'Berhenti'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] text-slate-400 tabular-nums">
                  <span className="uppercase">{log.source === 'simulation' ? 'SIMULASI' : 'LANGSUNG'}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString('id-ID', { hour12: false })}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ScientificDisclaimer compact />
    </div>
  );
}
