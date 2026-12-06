import { FlaskConical } from 'lucide-react';

interface ScientificDisclaimerProps {
  compact?: boolean;
}

export function ScientificDisclaimer({ compact = false }: ScientificDisclaimerProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white/80 p-4 dark:border-slate-800 dark:bg-[#0B1D36]/80">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0875C9]/10 text-[#0875C9] dark:text-[#20C5E8]">
          <FlaskConical className="h-4 w-4" />
        </div>
        <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p className="font-semibold text-[#071B35] dark:text-slate-100">
            Catatan Prototipe Riset & Batasan Ilmiah
          </p>
          {compact ? (
            <p className="mt-1">
              Penurunan kekeruhan dan estimasi TDS berbasis konduktivitas (EC) hanya menunjukkan
              penjernihan fisik. Kekeruhan rendah tidak membuktikan keamanan mikrobiologis maupun
              kelayakan air untuk langsung diminum tanpa uji laboratorium terakreditasi.
            </p>
          ) : (
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                Air hasil filtrasi di outlet tidak otomatis terbukti aman untuk diminum; kelayakan
                konsumsi memerlukan pengujian laboratorium mikrobiologis dan kimia terakreditasi.
              </li>
              <li>
                Kekeruhan rendah tidak membuktikan ketiadaan bakteri, virus, atau protozoa, dan
                estimasi TDS dari sensor konduktivitas tidak dapat mengidentifikasi kontaminan kimia
                terlarut secara spesifik.
              </li>
              <li>
                Karbon Aktif Granular (GAC) mengadsorpsi senyawa organik tertentu yang memengaruhi
                bau dan warna, bukan seluruh zat berbahaya.
              </li>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
