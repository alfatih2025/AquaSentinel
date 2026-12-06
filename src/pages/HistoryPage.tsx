import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { HistoryLogEntry } from '../types/water';

interface HistoryPageProps {
  logs: HistoryLogEntry[];
}

export function HistoryPage({ logs }: HistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (categoryFilter !== 'all' && log.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && log.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        log.analysisSummary.toLowerCase().includes(q) ||
        log.notificationMessage.toLowerCase().includes(q) ||
        log.filtrationStatus.toLowerCase().includes(q) ||
        log.source.toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery, categoryFilter, severityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredLogs.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setSeverityFilter('all');
    setPage(1);
  };

  const severityLabel = (severity: HistoryLogEntry['severity']) => {
    if (severity === 'critical') return 'Kritis';
    if (severity === 'warning') return 'Peringatan';
    return 'Normal';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#071B35] dark:text-white">
          Riwayat Aktivitas Sistem
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Catatan audit kronologis pengukuran sensor, status pompa, siklus filtrasi, dan diagnostik AI.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#0B1D36]">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari analisis, peringatan, status..."
            aria-label="Cari log riwayat"
            className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] py-2 pr-3 pl-9 text-xs text-[#071B35] placeholder:text-slate-400 focus:border-[#0875C9] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter berdasarkan kategori"
            className="rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 text-xs font-medium text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="all">Semua Kategori</option>
            <option value="measurement">Pengukuran Sensor</option>
            <option value="pump">Aktivitas Pompa</option>
            <option value="filtration">Kontrol Filtrasi</option>
            <option value="analysis">Analisis AI / Aturan</option>
            <option value="alert">Peringatan</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter berdasarkan tingkat keparahan"
            className="rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 text-xs font-medium text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="all">Semua Tingkat</option>
            <option value="nominal">Normal</option>
            <option value="warning">Peringatan</option>
            <option value="critical">Kritis</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
        {paginatedRows.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-[#071B35] dark:text-white">
              Tidak ada entri riwayat yang cocok
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Coba hapus kata kunci pencarian atau pilih semua kategori.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg bg-[#0875C9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0663AB]"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F3F8FC] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Nilai Sensor</th>
                  <th className="px-4 py-3">Pompa / Mode</th>
                  <th className="px-4 py-3">Hasil Analisis</th>
                  <th className="px-4 py-3">Notifikasi Sistem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedRows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      <div>{new Date(row.timestamp).toLocaleTimeString('id-ID', { hour12: false })}</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(row.timestamp).toLocaleDateString('id-ID')} · {row.source === 'simulation' ? 'SIMULASI' : 'LANGSUNG'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono tabular-nums text-[#071B35] dark:text-slate-100">
                      <div>
                        Kekeruhan: {row.inletTurbidity.toFixed(1)} → {row.outletTurbidity.toFixed(2)} NTU
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        pH {row.ph.toFixed(2)} · {row.tdsPpm} ppm · {row.temperatureC.toFixed(1)} °C
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 font-semibold ${
                          row.pumpStatus === 'Running'
                            ? 'bg-emerald-50 text-[#10B981] dark:bg-emerald-950/40'
                            : 'bg-amber-50 text-[#F59E0B] dark:bg-amber-950/40'
                        }`}
                      >
                        {row.pumpStatus === 'Running' ? 'Berjalan' : 'Berhenti'}
                      </span>
                      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {row.filtrationStatus}
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[#071B35] dark:text-slate-200">
                      {row.analysisSummary}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-slate-600 dark:text-slate-300">
                      <span
                        className={`mr-1.5 font-semibold uppercase ${
                          row.severity === 'critical'
                            ? 'text-[#EF4444]'
                            : row.severity === 'warning'
                              ? 'text-[#F59E0B]'
                              : 'text-[#10B981]'
                        }`}
                      >
                        {severityLabel(row.severity)}
                      </span>
                      · {row.notificationMessage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            Menampilkan {filteredLogs.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filteredLogs.length)} dari {filteredLogs.length} entri
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              aria-label="Halaman sebelumnya"
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-[#071B35] hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Sebelumnya
            </button>
            <span className="font-mono tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              aria-label="Halaman berikutnya"
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-[#071B35] hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Berikutnya
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
