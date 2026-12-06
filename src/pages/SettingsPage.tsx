import { useState } from 'react';
import { Bell, Cpu, Database, Moon, RotateCcw, Save, Sun, User } from 'lucide-react';
import type { AppSettings, MqttConfig, OperationMode } from '../types/water';
import { getOptionalCloudConfigStatus } from '../services/storageService';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

interface SettingsPageProps {
  settings: AppSettings;
  mqttConfig: MqttConfig;
  operationMode: OperationMode;
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateMqttConfig: (next: MqttConfig) => void;
  onSwitchMode: (mode: OperationMode) => void;
  onResetSimulationData: () => void;
  onNotifySaved: (section: string) => void;
}

export function SettingsPage({
  settings,
  mqttConfig,
  operationMode,
  onUpdateSettings,
  onUpdateMqttConfig,
  onSwitchMode,
  onResetSimulationData,
  onNotifySaved,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [mqttDraft, setMqttDraft] = useState<MqttConfig>(mqttConfig);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const cloudStatus = getOptionalCloudConfigStatus();

  const saveAll = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(draft);
    onUpdateMqttConfig(mqttDraft);
    onNotifySaved('Konfigurasi');
  };

  return (
    <form onSubmit={saveAll} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#071B35] dark:text-white">
            Pengaturan Sistem
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Atur profil peneliti, interval pengambilan data perangkat, topik MQTT, ambang batas notifikasi, tema, dan penyimpanan telemetri.
          </p>
        </div>

        <button
          type="submit"
          className="flex items-center gap-2 self-start whitespace-nowrap rounded-lg bg-[#0875C9] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0663AB]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Simpan Preferensi</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Profile */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <User className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
            <h2 className="text-base font-bold text-[#071B35] dark:text-white">
              Profil Peneliti
            </h2>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={draft.profile.name}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, name: e.target.value } })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Peran / Jabatan
              </label>
              <input
                type="text"
                value={draft.profile.role}
                onChange={(e) =>
                  setDraft({ ...draft, profile: { ...draft.profile, role: e.target.value } })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Institusi
              </label>
              <input
                type="text"
                value={draft.profile.institution}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    profile: { ...draft.profile, institution: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
        </section>

        {/* 2. Theme & Data Mode Preferences */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Sun className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
            <h2 className="text-base font-bold text-[#071B35] dark:text-white">
              Tema & Mode Telemetri
            </h2>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#071B35] dark:text-white">Tema Antarmuka</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Beralih antara mode terang laboratorium dan mode gelap navy tua
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#F3F8FC] p-1 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...draft, theme: 'light' as const };
                    setDraft(updated);
                    onUpdateSettings(updated);
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold ${
                    draft.theme === 'light'
                      ? 'bg-white text-[#071B35] shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Terang
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...draft, theme: 'dark' as const };
                    setDraft(updated);
                    onUpdateSettings(updated);
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold ${
                    draft.theme === 'dark'
                      ? 'bg-[#0875C9] text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Gelap
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <p className="font-semibold text-[#071B35] dark:text-white">Mode Operasi</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Pilih antara simulasi deterministik atau aliran MQTT ESP32 langsung
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#F3F8FC] p-1 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onSwitchMode('simulation')}
                  className={`rounded-md px-3 py-1.5 font-semibold ${
                    operationMode === 'simulation'
                      ? 'bg-[#0875C9] text-white'
                      : 'text-slate-500'
                  }`}
                >
                  Simulasi
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchMode('live')}
                  className={`rounded-md px-3 py-1.5 font-semibold ${
                    operationMode === 'live'
                      ? 'bg-[#10B981] text-white'
                      : 'text-slate-500'
                  }`}
                >
                  Langsung
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Device & MQTT Configuration */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Cpu className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
            <h2 className="text-base font-bold text-[#071B35] dark:text-white">
              Konfigurasi Perangkat & MQTT
            </h2>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Interval Pengambilan Data Simulasi (ms)
              </label>
              <select
                value={draft.pollingIntervalMs}
                onChange={(e) =>
                  setDraft({ ...draft, pollingIntervalMs: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value={1500}>1.500 ms (Demo Cepat)</option>
                <option value={3000}>3.000 ms (Standar)</option>
                <option value={5000}>5.000 ms (Hemat Bandwidth)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                URL Broker MQTT WebSocket
              </label>
              <input
                type="text"
                value={mqttDraft.brokerUrl}
                onChange={(e) => setMqttDraft({ ...mqttDraft, brokerUrl: e.target.value })}
                placeholder="wss://broker.example.com:8884/mqtt"
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Prefiks Topik MQTT
              </label>
              <input
                type="text"
                value={mqttDraft.topicPrefix}
                onChange={(e) => setMqttDraft({ ...mqttDraft, topicPrefix: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
        </section>

        {/* 4. Notification Preferences */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Bell className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
            <h2 className="text-base font-bold text-[#071B35] dark:text-white">
              Ambang Batas Notifikasi
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Maks. Kekeruhan Outlet (NTU)
              </label>
              <input
                type="number"
                step="0.5"
                value={draft.notifications.highOutletTurbidityThresholdNtu}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      highOutletTurbidityThresholdNtu: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Min. Laju Aliran (L/mnt)
              </label>
              <input
                type="number"
                step="0.1"
                value={draft.notifications.lowFlowRateThresholdLpm}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      lowFlowRateThresholdLpm: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Batas Bawah pH
              </label>
              <input
                type="number"
                step="0.1"
                value={draft.notifications.lowPhThreshold}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      lowPhThreshold: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                Batas Atas pH
              </label>
              <input
                type="number"
                step="0.1"
                value={draft.notifications.highPhThreshold}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      highPhThreshold: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <label className="col-span-2 mt-1 flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={draft.notifications.enableRealTimeAlerts}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notifications: {
                      ...draft.notifications,
                      enableRealTimeAlerts: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 rounded border-slate-300 text-[#0875C9]"
              />
              <span>Aktifkan peringatan anomali real-time di laci notifikasi</span>
            </label>
          </div>
        </section>
      </div>

      {/* 5. Data & Database Integration Settings */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#0875C9] dark:text-[#20C5E8]" />
              <h2 className="text-base font-bold text-[#071B35] dark:text-white">
                Integrasi Data & Database
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Opsi backend cloud: Firebase ({cloudStatus.firebaseConfigured ? 'Env Terkonfigurasi' : 'Env Opsional'}) · Supabase ({cloudStatus.supabaseConfigured ? 'Env Terkonfigurasi' : 'Env Opsional'})
            </p>
          </div>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="flex items-center gap-2 self-start whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-[#EF4444] transition-colors hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Data Simulasi</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
              Target Penyimpanan Aktif
            </label>
            <select
              value={draft.databaseProvider}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  databaseProvider: e.target.value as AppSettings['databaseProvider'],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="local">Browser Lokal + Telemetri Memori</option>
              <option value="firebase">Firebase Firestore (melalui Konfigurasi Env)</option>
              <option value="supabase">Supabase PostgreSQL (melalui Konfigurasi Env)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
              Jendela Retensi Riwayat (Hari)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={draft.retentionDays}
              onChange={(e) => setDraft({ ...draft, retentionDays: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Dataset Simulasi?"
        description="Tindakan ini akan memulihkan buffer telemetri awal 30 hari, mengatur ulang jam pemakaian tahap filter, dan menghapus status lonjakan/anomali simulasi."
        confirmLabel="Reset Data"
        cancelLabel="Batal"
        danger
        onConfirm={() => {
          setResetConfirmOpen(false);
          onResetSimulationData();
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </form>
  );
}
