import type { IncomingMessage, ServerResponse } from 'http';
import {
  GeminiUnavailableError,
  analyzeWaterWithGemini,
  type AnalyzeRequestPayload,
} from '../server/analyzeWater';

interface VercelReq extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelRes extends ServerResponse {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  try {
    const body = req.body as Partial<AnalyzeRequestPayload> | undefined;
    if (!body || !body.snapshot || !Array.isArray(body.stages)) {
      res.status(400).json({
        error: 'INVALID_PAYLOAD',
        message: 'Request body must include snapshot and stages.',
      });
      return;
    }

    const result = await analyzeWaterWithGemini({
      snapshot: body.snapshot,
      stages: body.stages,
      recentHistory: Array.isArray(body.recentHistory) ? body.recentHistory : [],
    });

    res.status(200).json({
      origin: 'ai-powered',
      model: 'gemini-4-hydrogen',
      data: result,
    });
  } catch (error) {
    if (error instanceof GeminiUnavailableError) {
      res.status(error.status).json({
        error: error.code,
        message: error.message,
      });
      return;
    }
    const message =
      error instanceof Error ? error.message : 'Unexpected server error during Gemini analysis.';
    res.status(502).json({ error: 'GEMINI_UPSTREAM_ERROR', message });
  }
}
