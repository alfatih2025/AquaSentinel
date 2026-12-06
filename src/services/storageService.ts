import type { AppSettings, MqttConfig } from '../types/water';

const SETTINGS_KEY = 'aquasentinel_settings_v1';
const MQTT_CONFIG_KEY = 'aquasentinel_mqtt_config_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  profile: {
    name: 'Dr. Nadia Pratama',
    role: 'Peneliti Utama AIoT Lingkungan',
    institution: 'Laboratorium Riset Hidro-Informatika',
    email: 'nadia.pratama@aquasentinel.research',
  },
  theme: 'light',
  pollingIntervalMs: 3000,
  retentionDays: 30,
  notifications: {
    highOutletTurbidityThresholdNtu: 5.0,
    lowPhThreshold: 6.5,
    highPhThreshold: 8.5,
    highTdsThresholdPpm: 500,
    lowFlowRateThresholdLpm: 1.5,
    enableRealTimeAlerts: true,
    enableAnomalySounds: false,
  },
  databaseProvider: 'local',
};

export const DEFAULT_MQTT_CONFIG: MqttConfig = {
  brokerUrl: import.meta.env.VITE_MQTT_BROKER_URL ?? '',
  topicPrefix: import.meta.env.VITE_MQTT_TOPIC_PREFIX ?? 'aquasentinel',
  clientId: 'aquasentinel_web_console',
  username: '',
  useTls: true,
};

export function loadStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      profile: { ...DEFAULT_SETTINGS.profile, ...(parsed.profile ?? {}) },
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...(parsed.notifications ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStoredSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredMqttConfig(): MqttConfig {
  try {
    const raw = localStorage.getItem(MQTT_CONFIG_KEY);
    if (!raw) return DEFAULT_MQTT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<MqttConfig>;
    // Never persist or read passwords from localStorage
    return {
      ...DEFAULT_MQTT_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_MQTT_CONFIG;
  }
}

export function saveStoredMqttConfig(config: MqttConfig): void {
  try {
    localStorage.setItem(MQTT_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOptionalCloudConfigStatus() {
  return {
    firebaseConfigured: Boolean(
      import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID
    ),
    supabaseConfigured: Boolean(
      import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
    ),
  };
}
