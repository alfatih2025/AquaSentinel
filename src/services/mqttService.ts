import mqtt, { type MqttClient } from 'mqtt';
import type {
  ControlMode,
  MqttConfig,
  MqttConnectionStatus,
  SensorSnapshot,
} from '../types/water';

export interface MqttHandlers {
  onStatusChange: (status: MqttConnectionStatus, message?: string) => void;
  onTelemetry: (snapshot: SensorSnapshot) => void;
}

class AquaMqttClient {
  private client: MqttClient | null = null;
  private activePrefix = 'aquasentinel';

  connect(config: MqttConfig, password: string, handlers: MqttHandlers) {
    this.disconnect();

    if (!config.brokerUrl.trim()) {
      handlers.onStatusChange(
        'error',
        'URL broker MQTT WebSocket belum dikonfigurasi. Masukkan URL wss:// atau ws:// pada menu Pengelolaan Perangkat atau Pengaturan.'
      );
      return;
    }

    if (
      !config.brokerUrl.startsWith('ws://') &&
      !config.brokerUrl.startsWith('wss://')
    ) {
      handlers.onStatusChange(
        'error',
        'Koneksi MQTT di browser memerlukan URL WebSocket yang diawali ws:// atau wss://'
      );
      return;
    }

    this.activePrefix = config.topicPrefix.replace(/\/+$/, '') || 'aquasentinel';
    handlers.onStatusChange('connecting');

    try {
      const client = mqtt.connect(config.brokerUrl, {
        clientId: config.clientId || `aquasentinel_web_${Math.random().toString(16).slice(2, 8)}`,
        username: config.username || undefined,
        password: password || undefined,
        clean: true,
        reconnectPeriod: 5000,
        connectTimeout: 8000,
      });

      this.client = client;

      client.on('connect', () => {
        handlers.onStatusChange('connected');
        const telemetryTopic = `${this.activePrefix}/telemetry`;
        client.subscribe(telemetryTopic, (err) => {
          if (err) {
            handlers.onStatusChange('error', `Gagal berlangganan topik ${telemetryTopic}: ${err.message}`);
          }
        });
      });

      client.on('message', (_topic, payloadBuffer) => {
        try {
          const parsed = JSON.parse(payloadBuffer.toString()) as Record<string, unknown>;
          const snapshot = normalizeEsp32Payload(parsed);
          if (snapshot) {
            handlers.onTelemetry(snapshot);
          }
        } catch {
          // Abaikan payload non-JSON
        }
      });

      client.on('error', (err) => {
        handlers.onStatusChange('error', err.message || 'Terjadi gangguan koneksi MQTT');
      });

      client.on('close', () => {
        if (this.client === client) {
          handlers.onStatusChange('disconnected');
        }
      });
    } catch (err) {
      handlers.onStatusChange(
        'error',
        err instanceof Error ? err.message : 'Gagal menginisialisasi klien MQTT WebSocket'
      );
    }
  }

  publishControl(command: { pumpCommand: 'START' | 'STOP'; controlMode: ControlMode }): boolean {
    if (!this.client || !this.client.connected) {
      return false;
    }
    const topic = `${this.activePrefix}/control`;
    this.client.publish(
      topic,
      JSON.stringify({
        ...command,
        timestamp: new Date().toISOString(),
      }),
      { qos: 1 }
    );
    return true;
  }

  disconnect() {
    if (this.client) {
      const old = this.client;
      this.client = null;
      old.end(true);
    }
  }
}

function asNumber(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeEsp32Payload(raw: Record<string, unknown>): SensorSnapshot | null {
  const inletObj = (raw.inlet as Record<string, unknown> | undefined) ?? raw;
  const outletObj = (raw.outlet as Record<string, unknown> | undefined) ?? raw;

  const inletTurb = asNumber(
    inletObj.turbidityNtu ?? raw.turbidityInlet ?? raw.inlet_turbidity,
    NaN
  );
  const outletTurb = asNumber(
    outletObj.turbidityNtu ?? raw.turbidityOutlet ?? raw.outlet_turbidity,
    NaN
  );
  const ph = asNumber(outletObj.ph ?? raw.ph ?? raw.outlet_ph, NaN);
  const tds = asNumber(outletObj.tdsPpm ?? raw.tds ?? raw.outlet_tds, NaN);
  const temp = asNumber(outletObj.temperatureC ?? raw.temperature ?? raw.temp_c, NaN);

  if ([inletTurb, outletTurb, ph, tds, temp].some((n) => Number.isNaN(n))) {
    return null;
  }

  const pumpRunning = Boolean(raw.pumpRunning ?? raw.pump_status ?? true);
  const controlMode: ControlMode =
    raw.controlMode === 'manual' || raw.mode === 'manual' ? 'manual' : 'automatic';

  return {
    id: `mqtt-${Date.now()}`,
    timestamp: new Date().toISOString(),
    inlet: {
      turbidityNtu: inletTurb,
      ph: asNumber(inletObj.ph ?? raw.inlet_ph, ph),
      tdsPpm: asNumber(inletObj.tdsPpm ?? raw.inlet_tds, tds + 10),
      temperatureC: asNumber(inletObj.temperatureC ?? raw.inlet_temp, temp),
    },
    outlet: {
      turbidityNtu: outletTurb,
      ph,
      tdsPpm: tds,
      temperatureC: temp,
    },
    flowRateLpm: asNumber(raw.flowRateLpm ?? raw.flow_rate, pumpRunning ? 3.2 : 0),
    pressureKpa: asNumber(raw.pressureKpa ?? raw.pressure_kpa, pumpRunning ? 26.0 : 0),
    pumpRunning,
    pumpCommanded: Boolean(raw.pumpCommanded ?? pumpRunning),
    controlMode,
    source: 'live',
    sensorHealth: {
      turbidity: 'online',
      ph: 'online',
      tds: 'online',
      temperature: 'online',
    },
  };
}

export const aquaMqttClient = new AquaMqttClient();
