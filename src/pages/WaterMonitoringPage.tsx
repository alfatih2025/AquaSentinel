import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, Calculator, Droplets, Info } from 'lucide-react';
import type { HistoricalRecord, OperationMode, SensorSnapshot } from '../types/water';
import {
  calculateTurbidityEfficiency,
  classifyPh,
  classifyTds,
  classifyTurbidity,
} from '../utils/waterAnalysis';
import { ScientificDisclaimer } from '../components/common/ScientificDisclaimer';

interface WaterMonitoringPageProps {
  snapshot: SensorSnapshot;
  liveSeries: HistoricalRecord[];
  operationMode: OperationMode;
}

export function WaterMonitoringPage({
  snapshot,
  liveSeries,
  operationMode,
}: WaterMonitoringPageProps) {
  const efficiency = calculateTurbidityEfficiency(
    snapshot.inlet.turbidityNtu,
    snapshot.outlet.turbidityNtu
  );

  const inletTurb = classifyTurbidity(snapshot.inlet.turbidityNtu);
  const outletTurb = classifyTurbidity(snapshot.outlet.turbidityNtu);
  const inletPh = classifyPh(snapshot.inlet.ph);
  const outletPh = classifyPh(snapshot.outlet.ph);
  const inletTds = classifyTds(snapshot.inlet.tdsPpm);
  const outletTds = classifyTds(snapshot.outlet.tdsPpm);

  const chartData = liveSeries.slice(-10).map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString('id-ID', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    }),
    'Inlet (NTU)': r.inletTurbidity,
    'Outlet (NTU)': r.outletTurbidity,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-[#0875C9] dark:text-[#20C5E8]">
            {operationMode === 'simulation' ? 'TELEMETRI SIMULASI' : 'TELEMETRI LANGSUNG'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#071B35] dark:text-white">
            Pemantauan Kualitas Air
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Pemantauan parameter fisika-kimia air inlet vs. outlet di seluruh rangkaian filtrasi empat tahap.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
          Sampel: {new Date(snapshot.timestamp).toLocaleTimeString('id-ID', { hour12: false })}
        </span>
      </div>

      {/* Inlet vs Outlet Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* A. INLET WATER */}
        <section
          aria-label="Parameter air masuk (inlet)"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0875C9]">
                Bagian A · Air Baku Masuk
              </span>
              <h2 className="text-lg font-bold text-[#071B35] dark:text-white">Air Inlet</h2>
            </div>
            <Droplets className="h-5 w-5 text-[#0875C9]" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">Kekeruhan (Turbidity)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {snapshot.inlet.turbidityNtu.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-400">NTU</span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Status: {inletTurb.label}
              </p>
            </div>

            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">pH</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {snapshot.inlet.ph.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-400">pH</span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Kondisi: {inletPh.label}
              </p>
            </div>

            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">TDS (Estimasi EC)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {Math.round(snapshot.inlet.tdsPpm)}{' '}
                <span className="text-xs font-normal text-slate-400">ppm</span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Kategori: {inletTds.label}
              </p>
            </div>

            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">Suhu</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {snapshot.inlet.temperatureC.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">°C</span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Probe DS18B20
              </p>
            </div>
          </div>
        </section>

        {/* B. OUTLET WATER */}
        <section
          aria-label="Parameter air keluar (outlet)"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#20C5E8]">
                Bagian B · Pasca-Tahap 4
              </span>
              <h2 className="text-lg font-bold text-[#071B35] dark:text-white">Air Outlet</h2>
            </div>
            <ArrowDownRight className="h-5 w-5 text-[#10B981]" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">Kekeruhan (Turbidity)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {snapshot.outlet.turbidityNtu.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-400">NTU</span>
              </p>
              <p className="mt-1 text-xs font-medium text-[#10B981]">
                Status: {outletTurb.label}
              </p>
            </div>

            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">pH</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {snapshot.outlet.ph.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-400">pH</span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Kondisi: {outletPh.label}
              </p>
            </div>

            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">TDS (Estimasi EC)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {Math.round(snapshot.outlet.tdsPpm)}{' '}
                <span className="text-xs font-normal text-slate-400">ppm</span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Kategori: {outletTds.label}
              </p>
            </div>

            <div className="rounded-lg bg-[#F3F8FC] p-3.5 dark:bg-slate-900/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">Suhu</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#071B35] tabular-nums dark:text-white">
                {snapshot.outlet.temperatureC.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">°C</span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                Probe DS18B20
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Automatic Turbidity Reduction Efficiency Calculator */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-center">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0875C9] dark:text-[#20C5E8]">
              <Calculator className="h-4 w-4" />
              <span>Kalkulator Otomatis Efisiensi Penurunan Kekeruhan</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-[#071B35] dark:text-white">
              Perhitungan Penjernihan Fisik
            </h2>
            <p className="mt-2 rounded-lg bg-[#F3F8FC] p-3 font-mono text-xs text-[#071B35] tabular-nums dark:bg-slate-900 dark:text-slate-200">
              Efisiensi (%) = (({snapshot.inlet.turbidityNtu.toFixed(2)} -{' '}
              {snapshot.outlet.turbidityNtu.toFixed(2)}) /{' '}
              {snapshot.inlet.turbidityNtu.toFixed(2)}) × 100% ={' '}
              <strong>{efficiency.toFixed(1)}%</strong>
            </p>
            <div className="mt-3 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              <span>
                Catatan: Efisiensi penurunan kekeruhan yang tinggi hanya mengukur pengurangan partikel
                tersuspensi dan <strong>tidak</strong> otomatis membuktikan air aman untuk diminum.
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-[#071B35] to-[#0875C9] p-6 text-center text-white">
            <span className="text-xs font-medium text-cyan-200">Penurunan Kekeruhan</span>
            <span className="mt-1 font-mono text-4xl font-bold tabular-nums">
              {efficiency.toFixed(1)}%
            </span>
            <span className="mt-2 font-mono text-xs text-cyan-100 tabular-nums">
              Δ {(snapshot.inlet.turbidityNtu - snapshot.outlet.turbidityNtu).toFixed(2)} NTU tersaring
            </span>
          </div>
        </div>
      </section>

      {/* Inlet vs Outlet Comparison Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[#071B35] dark:text-white">
            Perbandingan Kekeruhan Inlet vs. Outlet (10 Interval Terakhir)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Perbandingan kekeruhan optik berdampingan pada sampel telemetri terbaru
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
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
              <Bar dataKey="Inlet (NTU)" fill="#0875C9" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Outlet (NTU)" fill="#20C5E8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <ScientificDisclaimer />
    </div>
  );
}
