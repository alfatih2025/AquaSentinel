import { useState } from 'react';
import { Cpu, Plug, Radio, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import type {
  DeviceInfo,
  MqttConfig,
  MqttConnectionStatus,
  OperationMode,
  SensorSnapshot,
} from '../types/water';

interface DeviceManagementPageProps {
  deviceInfo: DeviceInfo;
  snapshot: SensorSnapshot;
  operationMode: OperationMode;
  mqttConfig: MqttConfig;
  mqttStatus: MqttConnectionStatus;
  mqttStatusMessage: string;
  onConnectMqtt: (config: MqttConfig, password: string) => void;
  onDisconnectMqtt: () => void;
  onSwitchMode: (mode: OperationMode) => void;
}

export function DeviceManagementPage({
  deviceInfo,
  snapshot,
  operationMode,
  mqttConfig,
  mqttStatus,
  mqttStatusMessage,
  onConnectMqtt,
  onDisconnectMqtt,
  onSwitchMode,
}: DeviceManagementPageProps) {
  const [formConfig, setFormConfig] = useState<MqttConfig>(mqttConfig);
  const [sessionPassword, setSessionPassword] = useState('');

  const sensors = [
    { name: 'Sensor Kekeruhan (Turbidity)', model: 'Nefelometri Optik (NTU)', status: snapshot.sensorHealth.turbidity },
    { name: 'Sensor pH', model: 'Elektroda Kaca Analog (0–14 pH)', status: snapshot.sensorHealth.ph },
    { name: 'Sensor TDS/EC', model: 'Probe Konduktivitas (est. ppm)', status: snapshot.sensorHealth.tds },
    { name: 'Sensor Suhu DS18B20', model: 'Digital Tahan Air 1-Wire (°C)', status: snapshot.sensorHealth.temperature },
  ];

  const sensorStatusLabel = (status: 'online' | 'simulated' | 'offline') => {
    if (status === 'online') return 'TERHUBUNG';
    if (status === 'simulated') return 'SIMULASI';
    return 'TERPUTUS';
  };

  const mqttStatusLabel = () => {
    if (mqttStatus === 'connected') return 'TERHUBUNG';
    if (mqttStatus === 'connecting') return 'MENGHUBUNGKAN';
    if (mqttStatus === 'error') return 'GALAT';
    return 'TERPUTUS';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (operationMode !== 'live') {
      onSwitchMode('live');
    }
    onConnectMqtt(formConfig, sessionPassword);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#071B35] dark:text-white">
            Pengelolaan Perangkat IoT
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Diagnostik pengendali perangkat keras, kanal sensor, aktuator pompa DC, dan konfigurasi MQTT melalui WebSocket.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSwitchMode(operationMode === 'simulation' ? 'live' : 'simulation')}
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#071B35] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1D36] dark:text-white"
          >
            {operationMode === 'simulation' ? 'Beralih ke Mode Langsung' : 'Beralih ke Mode Simulasi'}
          </button>
        </div>
      </div>

      {/* Hardware Profile + Generated Unit Photo */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <img
            src="/src/assets/images/esp32_water_rig_1796529057906.jpg"
            alt="Prototipe Perangkat Keras Filtrasi Air ESP32 AquaSentinel AI"
            referrerPolicy="no-referrer"
            className="h-52 w-full object-cover"
          />
          <div className="p-4">
            <p className="text-xs font-semibold text-[#0875C9] dark:text-[#20C5E8]">
              Unit Perangkat Keras Riset
            </p>
            <h2 className="mt-0.5 text-base font-bold text-[#071B35] dark:text-white">
              {deviceInfo.deviceName}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Prototipe inline 4 tahap dengan jembatan telemetri ESP32 DevKit dan kontrol relai pompa DC.
            </p>
          </div>
        </div>

        {/* Core Hardware Spec Table */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-[#0875C9] dark:text-[#20C5E8]" />
              <h2 className="text-base font-bold text-[#071B35] dark:text-white">
                Identitas & Telemetri Pengendali
              </h2>
            </div>
            <span
              className={`rounded px-2.5 py-1 font-mono text-xs font-semibold ${
                operationMode === 'simulation'
                  ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                  : mqttStatus === 'connected'
                    ? 'bg-emerald-50 text-[#10B981] dark:bg-emerald-950/40'
                    : 'bg-red-50 text-[#EF4444] dark:bg-red-950/40'
              }`}
            >
              {operationMode === 'simulation'
                ? 'SIMULASI'
                : mqttStatus === 'connected'
                  ? 'TERHUBUNG'
                  : 'TERPUTUS'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="rounded-lg bg-[#F3F8FC] p-3 dark:bg-slate-900">
              <p className="text-slate-500 dark:text-slate-400">Nama Perangkat</p>
              <p className="mt-1 font-semibold text-[#071B35] dark:text-white">
                {deviceInfo.deviceName}
              </p>
            </div>
            <div className="rounded-lg bg-[#F3F8FC] p-3 dark:bg-slate-900">
              <p className="text-slate-500 dark:text-slate-400">ID Perangkat</p>
              <p className="mt-1 font-mono font-semibold text-[#071B35] dark:text-white">
                {deviceInfo.deviceId}
              </p>
            </div>
            <div className="rounded-lg bg-[#F3F8FC] p-3 dark:bg-slate-900">
              <p className="text-slate-500 dark:text-slate-400">Mikrokontroler</p>
              <p className="mt-1 font-semibold text-[#071B35] dark:text-white">
                {deviceInfo.microcontroller}
              </p>
            </div>
            <div className="rounded-lg bg-[#F3F8FC] p-3 dark:bg-slate-900">
              <p className="text-slate-500 dark:text-slate-400">Komunikasi & Protokol</p>
              <p className="mt-1 font-semibold text-[#071B35] dark:text-white">
                {deviceInfo.communication} melalui {deviceInfo.protocol}
              </p>
            </div>
            <div className="rounded-lg bg-[#F3F8FC] p-3 dark:bg-slate-900">
              <p className="text-slate-500 dark:text-slate-400">Komunikasi Terakhir</p>
              <p className="mt-1 font-mono tabular-nums text-[#071B35] dark:text-white">
                {new Date(deviceInfo.lastCommunication).toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-lg bg-[#F3F8FC] p-3 dark:bg-slate-900">
              <p className="text-slate-500 dark:text-slate-400">Aktuator · Pompa Air DC</p>
              <p className="mt-1 font-mono font-semibold text-[#071B35] dark:text-white">
                {snapshot.pumpRunning ? 'AKTIF (MENYALA)' : 'SIAGA (MATI)'} · {snapshot.controlMode === 'automatic' ? 'OTOMATIS' : 'MANUAL'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sensors & MQTT WebSocket Configuration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Sensors Status */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <h2 className="text-base font-bold text-[#071B35] dark:text-white">
            Kanal Sensor & Aktuator Terhubung
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {sensors.map((sensor) => (
              <div key={sensor.name} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <p className="font-semibold text-[#071B35] dark:text-white">{sensor.name}</p>
                  <p className="text-slate-500 dark:text-slate-400">{sensor.model}</p>
                </div>
                <span
                  className={`rounded px-2 py-0.5 font-mono font-semibold uppercase ${
                    sensor.status === 'online'
                      ? 'bg-emerald-50 text-[#10B981] dark:bg-emerald-950/40'
                      : sensor.status === 'simulated'
                        ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'bg-red-50 text-[#EF4444] dark:bg-red-950/40'
                  }`}
                >
                  {sensorStatusLabel(sensor.status)}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between py-3 text-xs">
              <div>
                <p className="font-semibold text-[#071B35] dark:text-white">Pompa Air DC</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Aktuator Relai / PWM 12V ({snapshot.flowRateLpm.toFixed(2)} L/mnt)
                </p>
              </div>
              <span
                className={`rounded px-2 py-0.5 font-mono font-semibold uppercase ${
                  snapshot.pumpRunning
                    ? 'bg-emerald-50 text-[#10B981] dark:bg-emerald-950/40'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {snapshot.pumpRunning ? 'Berjalan' : 'Berhenti'}
              </span>
            </div>
          </div>
        </section>

        {/* Secure MQTT WebSocket Configuration */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0B1D36]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {mqttStatus === 'connected' ? (
                <Wifi className="h-4 w-4 text-[#10B981]" />
              ) : (
                <WifiOff className="h-4 w-4 text-slate-400" />
              )}
              <h2 className="text-base font-bold text-[#071B35] dark:text-white">
                Jembatan MQTT melalui WebSocket
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              {mqttStatusLabel()}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {mqttStatusMessage}
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                URL Broker WebSocket (via env <code className="font-mono">VITE_MQTT_BROKER_URL</code> atau kustom)
              </label>
              <input
                type="text"
                value={formConfig.brokerUrl}
                onChange={(e) => setFormConfig({ ...formConfig, brokerUrl: e.target.value })}
                placeholder="wss://broker.example.com:8884/mqtt"
                className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-xs text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                  Prefiks Topik
                </label>
                <input
                  type="text"
                  value={formConfig.topicPrefix}
                  onChange={(e) => setFormConfig({ ...formConfig, topicPrefix: e.target.value })}
                  placeholder="aquasentinel"
                  className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-xs text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                  ID Klien
                </label>
                <input
                  type="text"
                  value={formConfig.clientId}
                  onChange={(e) => setFormConfig({ ...formConfig, clientId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-xs text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                  Nama Pengguna (Opsional)
                </label>
                <input
                  type="text"
                  value={formConfig.username}
                  onChange={(e) => setFormConfig({ ...formConfig, username: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-xs text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700 dark:text-slate-300">
                  Kata Sandi Sesi (Hanya Memori)
                </label>
                <input
                  type="password"
                  value={sessionPassword}
                  onChange={(e) => setSessionPassword(e.target.value)}
                  placeholder="Tidak pernah disimpan ke penyimpanan"
                  className="w-full rounded-lg border border-slate-200 bg-[#F3F8FC] px-3 py-2 font-mono text-xs text-[#071B35] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#F3F8FC] p-2.5 text-[11px] text-slate-600 dark:bg-slate-900 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#0875C9]" />
              <span>
                Kata sandi broker hanya disimpan di memori selama sesi ini dan tidak pernah ditulis
                ke kode maupun penyimpanan browser.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#0875C9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0663AB]"
              >
                <Plug className="h-3.5 w-3.5" />
                <span>Hubungkan MQTT</span>
              </button>
              <button
                type="button"
                onClick={onDisconnectMqtt}
                disabled={mqttStatus === 'disconnected'}
                className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Radio className="h-3.5 w-3.5" />
                <span>Putuskan</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
