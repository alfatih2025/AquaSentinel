import type {
  AnalysisResult,
  FiltrationStage,
  HistoricalRecord,
  NotificationPreferences,
  SensorSnapshot,
} from '../types/water';
import { calculateTurbidityEfficiency, runRuleBasedAnalysis } from '../utils/waterAnalysis';
import type { GeminiAnalysisOutput } from '../../server/analyzeWater';

export interface BackendHealth {
  ok: boolean;
  geminiConfigured: boolean;
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return { ok: false, geminiConfigured: false };
    }
    const data = (await res.json()) as { ok?: boolean; geminiConfigured?: boolean };
    return {
      ok: Boolean(data.ok),
      geminiConfigured: Boolean(data.geminiConfigured),
    };
  } catch {
    return { ok: false, geminiConfigured: false };
  }
}

export interface AnalyzeResponse {
  result: AnalysisResult;
  fallbackReason?: string;
}

export async function requestWaterAnalysis(params: {
  mode: 'gemini' | 'rule-based';
  snapshot: SensorSnapshot;
  stages: FiltrationStage[];
  recentHistory: HistoricalRecord[];
  prefs: NotificationPreferences;
}): Promise<AnalyzeResponse> {
  const { mode, snapshot, stages, recentHistory, prefs } = params;

  if (mode === 'rule-based') {
    const origin = snapshot.source === 'simulation' ? 'simulated' : 'rule-based';
    return {
      result: runRuleBasedAnalysis(snapshot, stages, recentHistory, prefs, origin),
    };
  }

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        snapshot,
        stages,
        recentHistory: recentHistory.slice(-12),
      }),
    });

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      const fallbackOrigin = snapshot.source === 'simulation' ? 'simulated' : 'rule-based';
      return {
        result: runRuleBasedAnalysis(snapshot, stages, recentHistory, prefs, fallbackOrigin),
        fallbackReason:
          errBody.message ||
          `API Gemini tidak tersedia (${response.status}). Dialihkan secara transparan ke ${fallbackOrigin === 'simulated' ? 'Analisis Simulasi' : 'Analisis Berbasis Aturan'}.`,
      };
    }

    const payload = (await response.json()) as {
      origin: 'ai-powered';
      model: string;
      data: GeminiAnalysisOutput;
    };

    const efficiency = calculateTurbidityEfficiency(
      snapshot.inlet.turbidityNtu,
      snapshot.outlet.turbidityNtu
    );

    const normalizedAnomalies = (payload.data.anomalies ?? []).map((a, index) => ({
      id: `ai-anom-${Date.now()}-${index}`,
      severity:
        a.severity === 'critical' || a.severity === 'warning' || a.severity === 'info'
          ? a.severity
          : 'info',
      code: a.code || 'OBSERVASI_AI',
      title: a.title || 'Observasi Telemetri',
      description: a.description || '',
      detectedAt: snapshot.timestamp,
    }));

    return {
      result: {
        id: `ai-analysis-${Date.now()}`,
        generatedAt: new Date().toISOString(),
        origin: 'ai-powered',
        modelLabel: `Gemini (${payload.model || 'gemini-4-hydrogen'})`,
        overallAnalysis: payload.data.overallAnalysis,
        waterQualityObservations: payload.data.waterQualityObservations ?? [],
        filtrationPerformance: {
          summary: payload.data.filtrationPerformanceSummary,
          turbidityEfficiencyPct: efficiency,
          outletTrendAssessment: payload.data.outletTrendAssessment,
          flowAndDurationNote: payload.data.flowAndDurationNote,
        },
        filterPerformanceAnalysis: payload.data.filterPerformanceAnalysis ?? [],
        anomalies: normalizedAnomalies,
        recommendations: payload.data.recommendations ?? [],
        scientificNotes: payload.data.scientificNotes ?? [],
      },
    };
  } catch (error) {
    const fallbackOrigin = snapshot.source === 'simulation' ? 'simulated' : 'rule-based';
    return {
      result: runRuleBasedAnalysis(snapshot, stages, recentHistory, prefs, fallbackOrigin),
      fallbackReason:
        error instanceof Error
          ? `${error.message}. Menampilkan ${fallbackOrigin === 'simulated' ? 'analisis simulasi' : 'analisis berbasis aturan'} deterministik.`
          : 'Gangguan jaringan saat menghubungi backend AI. Menampilkan analisis deterministik.',
    };
  }
}
