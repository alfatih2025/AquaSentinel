import {
  Activity,
  BarChart3,
  BrainCircuit,
  Cpu,
  Droplets,
  GitCommitHorizontal,
  History,
  LayoutDashboard,
  Settings,
  X,
} from 'lucide-react';
import type { NavPage, OperationMode } from '../../types/water';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  operationMode: OperationMode;
  onSwitchMode: (mode: OperationMode) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Pemantauan Air', icon: Droplets },
  { id: 'filtration', label: 'Sistem Filtrasi', icon: GitCommitHorizontal },
  { id: 'intelligence', label: 'Kecerdasan AI', icon: BrainCircuit },
  { id: 'analytics', label: 'Analitik', icon: BarChart3 },
  { id: 'history', label: 'Riwayat', icon: History },
  { id: 'devices', label: 'Pengelolaan Perangkat', icon: Cpu },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  operationMode,
  onSwitchMode,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-[#071B35] text-slate-100">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0875C9] to-[#20C5E8] text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="whitespace-nowrap text-base font-bold tracking-tight text-white">
              AquaSentinel AI
            </p>
            <p className="text-[11px] font-medium text-slate-400">
              Intelijen Air AIoT
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#0875C9] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#20C5E8]' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Operation Mode Switcher */}
      <div className="border-t border-white/10 p-4">
        <p className="mb-2 text-xs font-medium text-slate-400">Sumber Data Telemetri</p>
        <div
          className="grid grid-cols-2 gap-1 rounded-lg bg-[#041124] p-1"
          role="group"
          aria-label="Pilih mode telemetri"
        >
          <button
            type="button"
            onClick={() => onSwitchMode('simulation')}
            className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              operationMode === 'simulation'
                ? 'bg-[#0875C9] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Simulasi
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('live')}
            className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              operationMode === 'live'
                ? 'bg-[#10B981] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            MQTT Langsung
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-slate-400">
          {operationMode === 'simulation'
            ? 'Menjalankan simulasi sensor deterministik.'
            : 'Mendengarkan aliran MQTT ESP32.'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/20 lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#071B35]/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-72 max-w-[85vw]">{content}</aside>
        </div>
      )}
    </>
  );
}
