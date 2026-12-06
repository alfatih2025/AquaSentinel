import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { FiltrationStage, HistoricalRecord, SensorSnapshot } from '../src/types/water';

export interface AnalyzeRequestPayload {
  snapshot: SensorSnapshot;
  stages: FiltrationStage[];
  recentHistory: HistoricalRecord[];
}

export interface GeminiAnalysisOutput {
  overallAnalysis: string;
  waterQualityObservations: string[];
  filtrationPerformanceSummary: string;
  outletTrendAssessment: string;
  flowAndDurationNote: string;
  filterPerformanceAnalysis: string[];
  anomalies: Array<{
    severity: 'info' | 'warning' | 'critical';
    code: string;
    title: string;
    description: string;
  }>;
  recommendations: string[];
  scientificNotes: string[];
}

export class GeminiUnavailableError extends Error {
  status: number;
  code: string;

  constructor(code: string, message: string, status = 503) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function isGeminiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

export async function analyzeWaterWithGemini(
  payload: AnalyzeRequestPayload
): Promise<GeminiAnalysisOutput> {
  if (!isGeminiKeyConfigured()) {
    throw new GeminiUnavailableError(
      'GEMINI_API_KEY_NOT_CONFIGURED',
      'Kunci API Gemini belum dikonfigurasi di server. Menggunakan analisis berbasis aturan / simulasi.',
      503
    );
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const { snapshot, stages, recentHistory } = payload;

  const trimmedHistory = (recentHistory ?? []).slice(-12).map((r) => ({
    timestamp: r.timestamp,
    inletTurbidity: r.inletTurbidity,
    outletTurbidity: r.outletTurbidity,
    outletPh: r.outletPh,
    outletTds: r.outletTds,
    temperatureC: r.temperatureC,
    flowRateLpm: r.flowRateLpm,
    efficiencyPct: r.efficiencyPct,
  }));

  const systemInstruction = `Anda adalah analis teknik lingkungan dan telemetri IoT untuk AquaSentinel AI, sebuah prototipe riset sistem filtrasi air 4 tahap (Tahap 1: Spons Kasar + Kerikil; Tahap 2: Pasir Silika; Tahap 3: Kartrid Sedimen Polipropilena; Tahap 4: Karbon Aktif Granular / GAC).

ATURAN INTEGRITAS ILMIAH (WAJIB DIPATUHI):
1. Seluruh hasil analisis dalam nilai JSON (overallAnalysis, waterQualityObservations, filtrationPerformanceSummary, outletTrendAssessment, flowAndDurationNote, filterPerformanceAnalysis, title/description anomalies, recommendations, scientificNotes) WAJIB ditulis dalam Bahasa Indonesia yang baku, ilmiah, dan ringkas.
2. JANGAN PERNAH menyatakan atau menyiratkan bahwa air hasil filtrasi otomatis aman atau layak diminum tanpa uji laboratorium mikrobiologi dan kimia terakreditasi.
3. JANGAN PERNAH menyatakan bahwa kekeruhan (turbidity) rendah membuktikan tidak adanya bakteri, virus, atau mikroorganisme.
4. JANGAN PERNAH mengklaim bahwa TDS (estimasi konduktivitas listrik) dapat mengidentifikasi seluruh jenis kontaminan atau spesies kimia.
5. JANGAN PERNAH mengklaim karbon aktif menghilangkan semua zat berbahaya; jelaskan bahwa GAC mengadsorpsi senyawa organik tertentu yang memengaruhi bau dan warna.
6. JANGAN PERNAH mengklaim AI/ML dapat memprediksi umur pasti filter tanpa data historis jangka panjang; perlakukan estimasi jam pakai dan tekanan sebagai indikator operasional.
7. Jelaskan secara jujur sumber data telemetri yang dianalisis ("${snapshot.source}").`;

  const promptText = JSON.stringify({
    telemetrySource: snapshot.source,
    currentSnapshot: snapshot,
    filtrationStages: stages,
    recentHistoryWindow: trimmedHistory,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analisis dataset pemantauan kualitas air dan performa filtrasi berikut lalu kembalikan temuan JSON terstruktur dalam Bahasa Indonesia:\n${promptText}`,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallAnalysis: { type: Type.STRING },
          waterQualityObservations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          filtrationPerformanceSummary: { type: Type.STRING },
          outletTrendAssessment: { type: Type.STRING },
          flowAndDurationNote: { type: Type.STRING },
          filterPerformanceAnalysis: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          anomalies: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                severity: { type: Type.STRING },
                code: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
              },
            },
          },
          recommendations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          scientificNotes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as GeminiAnalysisOutput;
  return parsed;
}
