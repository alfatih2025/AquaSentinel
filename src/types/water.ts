export type NavPage =
  | 'dashboard'
  | 'monitoring'
  | 'filtration'
  | 'intelligence'
  | 'analytics'
  | 'history'
  | 'devices'
  | 'settings';

export type OperationMode = 'simulation' | 'live';
export type ControlMode = 'automatic' | 'manual';
export type MqttConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
export type AnalysisOrigin = 'ai-powered' | 'rule-based' | 'simulated';
export type TimeRangeOption = '24h' | '7d' | '30d' | 'custom';

export interface WaterMetrics {
  turbidityNtu: number;
  ph: number;
  tdsPpm: number;
  temperatureC: number;
}

export interface SensorSnapshot {
  id: string;
  timestamp: string;
  inlet: WaterMetrics;
  outlet: WaterMetrics;
  flowRateLpm: number;
  pressureKpa: number;
  pumpRunning: boolean;
  pumpCommanded: boolean;
  controlMode: ControlMode;
  source: OperationMode;
  sensorHealth: {
    turbidity: 'online' | 'offline' | 'simulated';
    ph: 'online' | 'offline' | 'simulated';
    tds: 'online' | 'offline' | 'simulated';
    temperature: 'online' | 'offline' | 'simulated';
  };
}

export interface HistoricalRecord {
  id: string;
  timestamp: string;
  inletTurbidity: number;
  outletTurbidity: number;
  inletPh: number;
  outletPh: number;
  inletTds: number;
  outletTds: number;
  temperatureC: number;
  flowRateLpm: number;
  efficiencyPct: number;
  pumpRunning: boolean;
  source: OperationMode;
}

export type FilterStageStatus = 'optimal' | 'fair' | 'attention' | 'offline';

export interface FiltrationStage {
  id: string;
  stageNumber: 1 | 2 | 3 | 4;
  name: string;
  shortTitle: string;
  media: string[];
  functionDescription: string;
  status: FilterStageStatus;
  conditionPct: number;
  estimatedUsageHours: number;
  maxRecommendedHours: number;
  differentialPressureKpa: number;
  turbidityContributionPct: number;
}

export interface AnomalyFinding {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  code: string;
  title: string;
  description: string;
  detectedAt: string;
}

export interface AnalysisResult {
  id: string;
  generatedAt: string;
  origin: AnalysisOrigin;
  modelLabel: string;
  overallAnalysis: string;
  waterQualityObservations: string[];
  filtrationPerformance: {
    summary: string;
    turbidityEfficiencyPct: number;
    outletTrendAssessment: string;
    flowAndDurationNote: string;
  };
  filterPerformanceAnalysis: string[];
  anomalies: AnomalyFinding[];
  recommendations: string[];
  scientificNotes: string[];
}

export interface HistoryLogEntry {
  id: string;
  timestamp: string;
  category: 'measurement' | 'pump' | 'filtration' | 'analysis' | 'alert';
  severity: 'nominal' | 'warning' | 'critical';
  pumpStatus: 'Running' | 'Stopped';
  filtrationStatus: string;
  inletTurbidity: number;
  outletTurbidity: number;
  ph: number;
  tdsPpm: number;
  temperatureC: number;
  analysisSummary: string;
  notificationMessage: string;
  source: OperationMode;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: string;
  read: boolean;
  source: OperationMode;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export interface MqttConfig {
  brokerUrl: string;
  topicPrefix: string;
  clientId: string;
  username: string;
  useTls: boolean;
}

export interface DeviceInfo {
  deviceName: string;
  deviceId: string;
  microcontroller: string;
  communication: string;
  protocol: string;
  firmwareVersion: string;
  ipAddress: string;
  lastCommunication: string;
}

export interface NotificationPreferences {
  highOutletTurbidityThresholdNtu: number;
  lowPhThreshold: number;
  highPhThreshold: number;
  highTdsThresholdPpm: number;
  lowFlowRateThresholdLpm: number;
  enableRealTimeAlerts: boolean;
  enableAnomalySounds: boolean;
}

export interface UserProfile {
  name: string;
  role: string;
  institution: string;
  email: string;
}

export interface AppSettings {
  profile: UserProfile;
  theme: 'light' | 'dark';
  pollingIntervalMs: number;
  retentionDays: number;
  notifications: NotificationPreferences;
  databaseProvider: 'local' | 'firebase' | 'supabase';
}
