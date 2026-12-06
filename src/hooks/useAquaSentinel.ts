import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AnalysisResult,
  AppSettings,
  ControlMode,
  DeviceInfo,
  FiltrationStage,
  HistoricalRecord,
  HistoryLogEntry,
  MqttConfig,
  MqttConnectionStatus,
  NavPage,
  OperationMode,
  SensorSnapshot,
  SystemNotification,
  ToastMessage,
} from '../types/water';
import {
  INITIAL_FILTRATION_STAGES,
  calculateTurbidityEfficiency,
  detectAnomalies,
  generateInitialHistory,
  generateNextSimulatedReading,
  roundTo,
  runRuleBasedAnalysis,
} from '../utils/waterAnalysis';
import {
  checkBackendHealth,
  requestWaterAnalysis,
} from '../services/aiService';
import { aquaMqttClient } from '../services/mqttService';
import {
  DEFAULT_SETTINGS,
  loadStoredMqttConfig,
  loadStoredSettings,
  saveStoredMqttConfig,
  saveStoredSettings,
} from '../services/storageService';

function createInitialSnapshot(): SensorSnapshot {
  return {
    id: 'snap-initial',
    timestamp: new Date().toISOString(),
    inlet: {
      turbidityNtu: 16.4,
      ph: 7.08,
      tdsPpm: 294,
      temperatureC: 26.3,
    },
    outlet: {
      turbidityNtu: 1.42,
      ph: 7.22,
      tdsPpm: 282,
      temperatureC: 26.4,
    },
    flowRateLpm: 3.42,
    pressureKpa: 27.2,
    pumpRunning: true,
    pumpCommanded: true,
    controlMode: 'automatic',
    source: 'simulation',
    sensorHealth: {
      turbidity: 'simulated',
      ph: 'simulated',
      tds: 'simulated',
      temperature: 'simulated',
    },
  };
}

function createInitialLogs(history: HistoricalRecord[]): HistoryLogEntry[] {
  return history
    .slice(-18)
    .reverse()
    .map((h, idx) => ({
      id: `log-seed-${idx}`,
      timestamp: h.timestamp,
      category: idx % 5 === 0 ? 'analysis' : 'measurement',
      severity: h.outletTurbidity > 4.5 ? 'warning' : 'nominal',
      pumpStatus: h.pumpRunning ? 'Running' : 'Stopped',
      filtrationStatus: h.pumpRunning ? '4-Tahap Aktif' : 'Siaga',
      inletTurbidity: h.inletTurbidity,
      outletTurbidity: h.outletTurbidity,
      ph: h.outletPh,
      tdsPpm: h.outletTds,
      temperatureC: h.temperatureC,
      analysisSummary: `Kekeruhan turun ${h.efficiencyPct.toFixed(1)}% (${h.inletTurbidity.toFixed(1)} -> ${h.outletTurbidity.toFixed(2)} NTU)`,
      notificationMessage:
        h.outletTurbidity > 4.5
          ? 'Kekeruhan outlet mendekati ambang batas atas'
          : 'Siklus rutin tercatat dalam rentang nominal',
      source: h.source,
    }));
}

export function useAquaSentinel() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [operationMode, setOperationMode] = useState<OperationMode>('simulation');
  const [controlMode, setControlMode] = useState<ControlMode>('automatic');
  const [pumpRunning, setPumpRunning] = useState<boolean>(true);
  const [surgeActive, setSurgeActive] = useState<boolean>(false);
  const [simulatedAnomalyMode, setSimulatedAnomalyMode] = useState<boolean>(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadStoredSettings());
  const [mqttConfig, setMqttConfig] = useState<MqttConfig>(() => loadStoredMqttConfig());
  const [mqttStatus, setMqttStatus] = useState<MqttConnectionStatus>('disconnected');
  const [mqttStatusMessage, setMqttStatusMessage] = useState<string>(
    'Belum terhubung ke broker MQTT WebSocket'
  );

  const [historicalRecords, setHistoricalRecords] = useState<HistoricalRecord[]>(() =>
    generateInitialHistory(30)
  );
  const [currentSnapshot, setCurrentSnapshot] = useState<SensorSnapshot>(() =>
    createInitialSnapshot()
  );
  const [stages, setStages] = useState<FiltrationStage[]>(INITIAL_FILTRATION_STAGES);
  const [historyLogs, setHistoryLogs] = useState<HistoryLogEntry[]>(() =>
    createInitialLogs(generateInitialHistory(30))
  );

  const [notifications, setNotifications] = useState<SystemNotification[]>([
    {
      id: 'notif-init-1',
      title: 'Mode Simulasi Aktif',
      message:
        'AquaSentinel AI menghasilkan telemetri riset deterministik hingga aliran MQTT ESP32 terhubung.',
      severity: 'info',
      timestamp: new Date().toISOString(),
      read: false,
      source: 'simulation',
    },
  ]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isLoadingView, setIsLoadingView] = useState<boolean>(false);

  const [geminiAvailable, setGeminiAvailable] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisNotice, setAnalysisNotice] = useState<string | null>(null);
  const [latestAnalysis, setLatestAnalysis] = useState<AnalysisResult>(() =>
    runRuleBasedAnalysis(
      createInitialSnapshot(),
      INITIAL_FILTRATION_STAGES,
      [],
      DEFAULT_SETTINGS.notifications,
      'simulated'
    )
  );

  const [liveAwaitingPacket, setLiveAwaitingPacket] = useState<boolean>(false);
  const [confirmStopPumpOpen, setConfirmStopPumpOpen] = useState<boolean>(false);

  const lastNotificationCodeRef = useRef<string | null>(null);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addNotification = useCallback(
    (notif: Omit<SystemNotification, 'id' | 'timestamp' | 'read'>) => {
      setNotifications((prev) => [
        {
          ...notif,
          id: `notif-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          read: false,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const appendLog = useCallback(
    (entry: Omit<HistoryLogEntry, 'id' | 'timestamp'>) => {
      setHistoryLogs((prev) => [
        {
          ...entry,
          id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
        },
        ...prev.slice(0, 199),
      ]);
    },
    []
  );

  // Sync theme class with <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveStoredSettings(settings);
  }, [settings]);

  // Check backend Gemini API availability once
  useEffect(() => {
    checkBackendHealth().then((health) => {
      setGeminiAvailable(health.geminiConfigured);
    });
  }, []);

  // Simulation Mode loop
  useEffect(() => {
    if (operationMode !== 'simulation') {
      return;
    }

    const timer = setInterval(() => {
      setCurrentSnapshot((prev) => {
        const next = generateNextSimulatedReading(
          prev,
          pumpRunning,
          controlMode,
          stages,
          surgeActive
        );

        // Apply optional simulated anomaly for competition / lab demonstration
        if (simulatedAnomalyMode) {
          next.outlet.turbidityNtu = roundTo(6.4 + Math.random() * 0.9, 2);
          next.flowRateLpm = pumpRunning ? 1.12 : 0;
          next.pumpCommanded = true;
          next.pumpRunning = false;
        }

        const efficiency = calculateTurbidityEfficiency(
          next.inlet.turbidityNtu,
          next.outlet.turbidityNtu
        );

        const rec: HistoricalRecord = {
          id: next.id,
          timestamp: next.timestamp,
          inletTurbidity: next.inlet.turbidityNtu,
          outletTurbidity: next.outlet.turbidityNtu,
          inletPh: next.inlet.ph,
          outletPh: next.outlet.ph,
          inletTds: next.inlet.tdsPpm,
          outletTds: next.outlet.tdsPpm,
          temperatureC: next.outlet.temperatureC,
          flowRateLpm: next.flowRateLpm,
          efficiencyPct: efficiency,
          pumpRunning: next.pumpRunning,
          source: 'simulation',
        };

        setHistoricalRecords((hist) => [...hist.slice(-360), rec]);

        if (pumpRunning && !simulatedAnomalyMode) {
          setStages((prevStages) =>
            prevStages.map((s) => {
              const nextHours = roundTo(s.estimatedUsageHours + 0.01, 2);
              const nextCond = Math.max(
                40,
                roundTo(100 - (nextHours / s.maxRecommendedHours) * 55, 1)
              );
              const nextStatus =
                nextCond >= 75 ? 'optimal' : nextCond >= 55 ? 'fair' : 'attention';
              return {
                ...s,
                estimatedUsageHours: nextHours,
                conditionPct: nextCond,
                status: nextStatus,
              };
            })
          );
        }

        if (settings.notifications.enableRealTimeAlerts) {
          const anomalies = detectAnomalies(
            next,
            historicalRecords.slice(-10),
            stages,
            settings.notifications
          );
          if (anomalies.length > 0 && lastNotificationCodeRef.current !== anomalies[0].code) {
            lastNotificationCodeRef.current = anomalies[0].code;
            addNotification({
              title: anomalies[0].title,
              message: anomalies[0].description,
              severity: anomalies[0].severity === 'critical' ? 'critical' : 'warning',
              source: 'simulation',
            });
          } else if (anomalies.length === 0) {
            lastNotificationCodeRef.current = null;
          }
        }

        return next;
      });
    }, settings.pollingIntervalMs);

    return () => clearInterval(timer);
  }, [
    operationMode,
    pumpRunning,
    controlMode,
    stages,
    surgeActive,
    simulatedAnomalyMode,
    settings.pollingIntervalMs,
    settings.notifications,
    historicalRecords,
    addNotification,
  ]);

  // Live MQTT connection helpers
  const connectLiveMqtt = useCallback(
    (customConfig?: MqttConfig, password = '') => {
      const cfg = customConfig ?? mqttConfig;
      saveStoredMqttConfig(cfg);
      setMqttConfig(cfg);
      setLiveAwaitingPacket(true);

      aquaMqttClient.connect(cfg, password, {
        onStatusChange: (status, message) => {
          setMqttStatus(status);
          setMqttStatusMessage(
            message ||
              (status === 'connected'
                ? `Terhubung ke ${cfg.brokerUrl} (${cfg.topicPrefix}/telemetry)`
                : status === 'connecting'
                  ? `Menghubungkan ke ${cfg.brokerUrl}...`
                  : 'Terputus dari broker MQTT')
          );

          if (status === 'connected') {
            pushToast({
              title: 'MQTT Terhubung',
              description: `Berlangganan ke topik ${cfg.topicPrefix}/telemetry`,
              variant: 'success',
            });
          } else if (status === 'error' && message) {
            pushToast({
              title: 'Pemberitahuan Koneksi MQTT',
              description: message,
              variant: 'warning',
            });
          }
        },
        onTelemetry: (liveSnap) => {
          setLiveAwaitingPacket(false);
          setCurrentSnapshot(liveSnap);
          setPumpRunning(liveSnap.pumpRunning);
          setControlMode(liveSnap.controlMode);

          const eff = calculateTurbidityEfficiency(
            liveSnap.inlet.turbidityNtu,
            liveSnap.outlet.turbidityNtu
          );

          setHistoricalRecords((hist) => [
            ...hist.slice(-360),
            {
              id: liveSnap.id,
              timestamp: liveSnap.timestamp,
              inletTurbidity: liveSnap.inlet.turbidityNtu,
              outletTurbidity: liveSnap.outlet.turbidityNtu,
              inletPh: liveSnap.inlet.ph,
              outletPh: liveSnap.outlet.ph,
              inletTds: liveSnap.inlet.tdsPpm,
              outletTds: liveSnap.outlet.tdsPpm,
              temperatureC: liveSnap.outlet.temperatureC,
              flowRateLpm: liveSnap.flowRateLpm,
              efficiencyPct: eff,
              pumpRunning: liveSnap.pumpRunning,
              source: 'live',
            },
          ]);

          appendLog({
            category: 'measurement',
            severity: liveSnap.outlet.turbidityNtu > 5 ? 'warning' : 'nominal',
            pumpStatus: liveSnap.pumpRunning ? 'Running' : 'Stopped',
            filtrationStatus: liveSnap.pumpRunning ? 'MQTT Langsung Aktif' : 'Siaga',
            inletTurbidity: liveSnap.inlet.turbidityNtu,
            outletTurbidity: liveSnap.outlet.turbidityNtu,
            ph: liveSnap.outlet.ph,
            tdsPpm: liveSnap.outlet.tdsPpm,
            temperatureC: liveSnap.outlet.temperatureC,
            analysisSummary: `Paket langsung: penurunan kekeruhan ${eff.toFixed(1)}%`,
            notificationMessage: 'Paket telemetri MQTT ESP32 diterima',
            source: 'live',
          });
        },
      });
    },
    [mqttConfig, pushToast, appendLog]
  );

  const disconnectMqtt = useCallback(() => {
    aquaMqttClient.disconnect();
    setMqttStatus('disconnected');
    setMqttStatusMessage('Terputus dari broker MQTT');
  }, []);

  const switchOperationMode = useCallback(
    (nextMode: OperationMode) => {
      if (nextMode === operationMode) return;
      setOperationMode(nextMode);

      if (nextMode === 'live') {
        setLiveAwaitingPacket(true);
        setCurrentSnapshot((prev) => ({
          ...prev,
          source: 'live',
          sensorHealth: {
            turbidity: mqttStatus === 'connected' ? 'online' : 'offline',
            ph: mqttStatus === 'connected' ? 'online' : 'offline',
            tds: mqttStatus === 'connected' ? 'online' : 'offline',
            temperature: mqttStatus === 'connected' ? 'online' : 'offline',
          },
        }));
        if (mqttConfig.brokerUrl.trim() && mqttStatus !== 'connected') {
          connectLiveMqtt(mqttConfig, '');
        }
        pushToast({
          title: 'Beralih ke Mode Langsung',
          description: mqttConfig.brokerUrl
            ? 'Mendengarkan telemetri MQTT ESP32.'
            : 'Konfigurasikan broker MQTT WebSocket di Pengelolaan Perangkat untuk menerima data ESP32 langsung.',
          variant: 'info',
        });
      } else {
        disconnectMqtt();
        setLiveAwaitingPacket(false);
        setCurrentSnapshot((prev) => ({
          ...prev,
          source: 'simulation',
          sensorHealth: {
            turbidity: 'simulated',
            ph: 'simulated',
            tds: 'simulated',
            temperature: 'simulated',
          },
        }));
        pushToast({
          title: 'Mode Simulasi Diaktifkan',
          description: 'Menampilkan telemetri kualitas air simulasi.',
          variant: 'info',
        });
      }
    },
    [operationMode, mqttStatus, mqttConfig, connectLiveMqtt, disconnectMqtt, pushToast]
  );

  const startFiltration = useCallback(() => {
    setPumpRunning(true);
    setSimulatedAnomalyMode(false);
    setCurrentSnapshot((prev) => ({
      ...prev,
      pumpRunning: true,
      pumpCommanded: true,
      flowRateLpm: prev.flowRateLpm > 0 ? prev.flowRateLpm : 3.4,
      pressureKpa: prev.pressureKpa > 0 ? prev.pressureKpa : 27.0,
    }));

    if (operationMode === 'live') {
      aquaMqttClient.publishControl({ pumpCommand: 'START', controlMode });
    }

    appendLog({
      category: 'pump',
      severity: 'nominal',
      pumpStatus: 'Running',
      filtrationStatus: `${controlMode === 'automatic' ? 'Otomatis' : 'Manual'} · Aktif`,
      inletTurbidity: currentSnapshot.inlet.turbidityNtu,
      outletTurbidity: currentSnapshot.outlet.turbidityNtu,
      ph: currentSnapshot.outlet.ph,
      tdsPpm: currentSnapshot.outlet.tdsPpm,
      temperatureC: currentSnapshot.outlet.temperatureC,
      analysisSummary: 'Pompa Air DC dinyalakan',
      notificationMessage:
        operationMode === 'simulation'
          ? 'Siklus filtrasi simulasi dimulai'
          : 'Perintah START dikirim ke ESP32',
      source: operationMode,
    });

    pushToast({
      title: 'Filtrasi Dimulai',
      description:
        operationMode === 'simulation'
          ? 'Pompa simulasi aktif mengalirkan air melalui 4 tahap filtrasi.'
          : 'Perintah START dikirim ke Pengendali AquaSentinel AI.',
      variant: 'success',
    });
  }, [operationMode, controlMode, currentSnapshot, appendLog, pushToast]);

  const requestStopFiltration = useCallback(() => {
    setConfirmStopPumpOpen(true);
  }, []);

  const confirmStopFiltration = useCallback(() => {
    setConfirmStopPumpOpen(false);
    setPumpRunning(false);
    setCurrentSnapshot((prev) => ({
      ...prev,
      pumpRunning: false,
      pumpCommanded: false,
      flowRateLpm: 0,
      pressureKpa: 0,
    }));

    if (operationMode === 'live') {
      aquaMqttClient.publishControl({ pumpCommand: 'STOP', controlMode });
    }

    appendLog({
      category: 'pump',
      severity: 'warning',
      pumpStatus: 'Stopped',
      filtrationStatus: 'Pompa Dihentikan Operator',
      inletTurbidity: currentSnapshot.inlet.turbidityNtu,
      outletTurbidity: currentSnapshot.outlet.turbidityNtu,
      ph: currentSnapshot.outlet.ph,
      tdsPpm: currentSnapshot.outlet.tdsPpm,
      temperatureC: currentSnapshot.outlet.temperatureC,
      analysisSummary: 'Pompa Air DC dihentikan melalui dialog konfirmasi',
      notificationMessage:
        operationMode === 'simulation'
          ? 'Pompa simulasi dihentikan oleh operator'
          : 'Perintah STOP dikirim ke ESP32',
      source: operationMode,
    });

    addNotification({
      title: 'Pompa Air DC Dihentikan',
      message: 'Filtrasi aktif dijeda sesuai konfirmasi operator.',
      severity: 'warning',
      source: operationMode,
    });

    pushToast({
      title: 'Filtrasi Dihentikan',
      description: 'Pompa air DC berhenti dengan aman.',
      variant: 'warning',
    });
  }, [operationMode, controlMode, currentSnapshot, appendLog, addNotification, pushToast]);

  const changeControlMode = useCallback(
    (mode: ControlMode) => {
      setControlMode(mode);
      setCurrentSnapshot((prev) => ({ ...prev, controlMode: mode }));
      if (operationMode === 'live') {
        aquaMqttClient.publishControl({
          pumpCommand: pumpRunning ? 'START' : 'STOP',
          controlMode: mode,
        });
      }
      const modeLabel = mode === 'automatic' ? 'Otomatis' : 'Manual';
      appendLog({
        category: 'filtration',
        severity: 'nominal',
        pumpStatus: pumpRunning ? 'Running' : 'Stopped',
        filtrationStatus: `Mode kontrol diatur ke ${modeLabel}`,
        inletTurbidity: currentSnapshot.inlet.turbidityNtu,
        outletTurbidity: currentSnapshot.outlet.turbidityNtu,
        ph: currentSnapshot.outlet.ph,
        tdsPpm: currentSnapshot.outlet.tdsPpm,
        temperatureC: currentSnapshot.outlet.temperatureC,
        analysisSummary: `Pengendali filtrasi dialihkan ke mode ${modeLabel.toUpperCase()}`,
        notificationMessage: `Mode pengendali diubah ke ${modeLabel}`,
        source: operationMode,
      });
      pushToast({
        title: `Mode ${modeLabel} Aktif`,
        description:
          operationMode === 'simulation'
            ? 'Mode pengendali simulasi diperbarui.'
            : 'Mode kontrol disinkronkan dengan ESP32.',
        variant: 'info',
      });
    },
    [operationMode, pumpRunning, currentSnapshot, appendLog, pushToast]
  );

  const runAnalysis = useCallback(
    async (mode: 'gemini' | 'rule-based') => {
      setIsAnalyzing(true);
      setAnalysisNotice(null);

      try {
        const res = await requestWaterAnalysis({
          mode,
          snapshot: currentSnapshot,
          stages,
          recentHistory: historicalRecords,
          prefs: settings.notifications,
        });

        setLatestAnalysis(res.result);
        if (res.fallbackReason) {
          setAnalysisNotice(res.fallbackReason);
        }

        const originTag =
          res.result.origin === 'ai-powered'
            ? 'AI-GEMINI'
            : res.result.origin === 'simulated'
              ? 'SIMULASI'
              : 'BERBASIS-ATURAN';

        appendLog({
          category: 'analysis',
          severity: res.result.anomalies.some((a) => a.severity === 'critical')
            ? 'critical'
            : res.result.anomalies.length > 0
              ? 'warning'
              : 'nominal',
          pumpStatus: currentSnapshot.pumpRunning ? 'Running' : 'Stopped',
          filtrationStatus: currentSnapshot.pumpRunning ? 'Aktif' : 'Berhenti',
          inletTurbidity: currentSnapshot.inlet.turbidityNtu,
          outletTurbidity: currentSnapshot.outlet.turbidityNtu,
          ph: currentSnapshot.outlet.ph,
          tdsPpm: currentSnapshot.outlet.tdsPpm,
          temperatureC: currentSnapshot.outlet.temperatureC,
          analysisSummary: `[${originTag}] Penurunan kekeruhan ${res.result.filtrationPerformance.turbidityEfficiencyPct.toFixed(1)}%`,
          notificationMessage: res.fallbackReason ?? 'Analisis kualitas air selesai',
          source: currentSnapshot.source,
        });

        pushToast({
          title:
            res.result.origin === 'ai-powered'
              ? 'Analisis Gemini AI Selesai'
              : res.result.origin === 'simulated'
                ? 'Analisis Simulasi Selesai'
                : 'Analisis Berbasis Aturan Selesai',
          description: res.fallbackReason
            ? 'Kunci API Gemini tidak tersedia; analisis cadangan diterapkan.'
            : 'Temuan kualitas air dan kinerja filtrasi diperbarui.',
          variant: res.fallbackReason ? 'info' : 'success',
        });
      } finally {
        setIsAnalyzing(false);
      }
    },
    [currentSnapshot, stages, historicalRecords, settings.notifications, appendLog, pushToast]
  );

  const navigateTo = useCallback((page: NavPage) => {
    setIsLoadingView(true);
    setActivePage(page);
    setTimeout(() => setIsLoadingView(false), 140);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const resetSimulationData = useCallback(() => {
    const freshHist = generateInitialHistory(30);
    setHistoricalRecords(freshHist);
    setStages(INITIAL_FILTRATION_STAGES);
    setCurrentSnapshot(createInitialSnapshot());
    setHistoryLogs(createInitialLogs(freshHist));
    setSurgeActive(false);
    setSimulatedAnomalyMode(false);
    setPumpRunning(true);
    pushToast({
      title: 'Dataset Simulasi Direset',
      description: 'Dataset awal 30 hari dan kondisi bersih tahap filtrasi telah dipulihkan.',
      variant: 'info',
    });
  }, [pushToast]);

  const deviceInfo: DeviceInfo = useMemo(
    () => ({
      deviceName: 'Pengendali AquaSentinel AI',
      deviceId: 'ESP32-AQSN-01',
      microcontroller: 'ESP32 DevKit',
      communication: 'MQTT',
      protocol: 'Wi-Fi',
      firmwareVersion: '1.4.2-aiot',
      ipAddress: operationMode === 'live' && mqttStatus === 'connected' ? '192.168.1.48' : '—',
      lastCommunication: currentSnapshot.timestamp,
    }),
    [operationMode, mqttStatus, currentSnapshot.timestamp]
  );

  const liveSeries = useMemo(() => historicalRecords.slice(-20), [historicalRecords]);

  return {
    activePage,
    navigateTo,
    isLoadingView,
    operationMode,
    switchOperationMode,
    controlMode,
    changeControlMode,
    pumpRunning,
    startFiltration,
    requestStopFiltration,
    confirmStopFiltration,
    confirmStopPumpOpen,
    setConfirmStopPumpOpen,
    surgeActive,
    setSurgeActive,
    simulatedAnomalyMode,
    setSimulatedAnomalyMode,
    currentSnapshot,
    liveAwaitingPacket,
    liveSeries,
    historicalRecords,
    stages,
    historyLogs,
    notifications,
    markAllNotificationsRead,
    clearNotifications,
    toasts,
    pushToast,
    dismissToast,
    geminiAvailable,
    isAnalyzing,
    analysisNotice,
    latestAnalysis,
    runAnalysis,
    mqttConfig,
    setMqttConfig,
    mqttStatus,
    mqttStatusMessage,
    connectLiveMqtt,
    disconnectMqtt,
    deviceInfo,
    settings,
    setSettings,
    resetSimulationData,
  };
}
