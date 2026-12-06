import { Bell, Check, Menu, Radio, Trash2, User, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  MqttConnectionStatus,
  NavPage,
  OperationMode,
  SystemNotification,
  UserProfile,
} from '../../types/water';

const PAGE_LABELS: Record<NavPage, string> = {
  dashboard: 'Dasbor',
  monitoring: 'Pemantauan Air',
  filtration: 'Sistem Filtrasi',
  intelligence: 'Kecerdasan AI',
  analytics: 'Analitik',
  history: 'Riwayat',
  devices: 'Pengelolaan Perangkat',
  settings: 'Pengaturan',
};

interface TopNavbarProps {
  activePage: NavPage;
  operationMode: OperationMode;
  mqttStatus: MqttConnectionStatus;
  notifications: SystemNotification[];
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  onOpenMobileMenu: () => void;
  onOpenProfileSettings: () => void;
  profile: UserProfile;
}

export function TopNavbar({
  activePage,
  operationMode,
  mqttStatus,
  notifications,
  onMarkAllRead,
  onClearNotifications,
  onOpenMobileMenu,
  onOpenProfileSettings,
  profile,
}: TopNavbarProps) {
  const [now, setNow] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const formattedDate = now.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('id-ID', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const connectionLabel =
    operationMode === 'simulation'
      ? 'ALIRAN SIMULASI'
      : mqttStatus === 'connected'
        ? 'LANGSUNG · ESP32 TERHUBUNG'
        : mqttStatus === 'connecting'
          ? 'LANGSUNG · MENGHUBUNGKAN'
          : 'LANGSUNG · TERPUTUS';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-[#0B1D36]/90">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile Trigger & Breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Menu className="h-4 w-4" />
          </button>

          <nav aria-label="Jejak navigasi" className="flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden text-slate-400 sm:inline">AquaSentinel AI</span>
            <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
              /
            </span>
            <span className="truncate font-semibold text-[#071B35] dark:text-slate-100">
              {PAGE_LABELS[activePage]}
            </span>
          </nav>
        </div>

        {/* Right: Connection State, Date/Time, Notifications, Profile */}
        <div className="flex items-center gap-3 sm:gap-5">
          {/* Device Connection Status */}
          <div
            className={`hidden items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold sm:flex whitespace-nowrap shrink-0 ${
              operationMode === 'simulation'
                ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
                : mqttStatus === 'connected'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300'
            }`}
          >
            {operationMode === 'live' && mqttStatus !== 'connected' ? (
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Radio className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{connectionLabel}</span>
          </div>

          {/* Current Date and Time */}
          <div className="hidden text-right xl:block">
            <p className="font-mono text-xs font-semibold tabular-nums text-[#071B35] dark:text-slate-100">
              {formattedTime}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{formattedDate}</p>
          </div>

          {/* Notification Button & Drawer */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
              aria-expanded={notifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl sm:w-96 dark:border-slate-700 dark:bg-[#0B1D36]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <span className="text-sm font-semibold text-[#071B35] dark:text-slate-100">
                    Notifikasi Sistem
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#0875C9] hover:bg-slate-100 dark:text-[#20C5E8] dark:hover:bg-slate-800"
                    >
                      <Check className="h-3 w-3" />
                      Tandai dibaca
                    </button>
                    <button
                      type="button"
                      onClick={onClearNotifications}
                      aria-label="Hapus semua notifikasi"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      Tidak ada notifikasi aktif.
                    </p>
                  ) : (
                    notifications.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-lg border p-2.5 text-xs ${
                          n.read
                            ? 'border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40'
                            : 'border-[#0875C9]/20 bg-[#F3F8FC] dark:border-[#20C5E8]/20 dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#071B35] dark:text-slate-100">
                            {n.title}
                          </span>
                          <span className="font-mono text-[10px] uppercase text-slate-400">
                            {n.source === 'simulation' ? 'SIMULASI' : 'LANGSUNG'}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">{n.message}</p>
                        <p className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                          {new Date(n.timestamp).toLocaleTimeString('id-ID', { hour12: false })}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <button
            type="button"
            onClick={onOpenProfileSettings}
            aria-label="Buka pengaturan profil peneliti"
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white py-1 pr-2.5 pl-1.5 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0875C9]/10 text-[#0875C9] dark:bg-[#20C5E8]/15 dark:text-[#20C5E8]">
              <User className="h-4 w-4" />
            </div>
            <div className="hidden text-left md:block">
              <p className="max-w-32 truncate text-xs font-semibold text-[#071B35] dark:text-slate-100">
                {profile.name}
              </p>
              <p className="max-w-32 truncate text-[10px] text-slate-500 dark:text-slate-400">
                Ketua Peneliti
              </p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
