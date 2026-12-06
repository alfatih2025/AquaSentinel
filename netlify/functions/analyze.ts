import {
  GeminiUnavailableError,
  analyzeWaterWithGemini,
  type AnalyzeRequestPayload,
} from '../../server/analyzeWater';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse(
      { error: 'METHOD_NOT_ALLOWED', message: 'Gunakan metode POST.' },
      405
    );
  }

  let body: Partial<AnalyzeRequestPayload> | undefined;
  try {
    body = (await req.json()) as Partial<AnalyzeRequestPayload> | undefined;
  } catch {
    return jsonResponse(
      {
        error: 'INVALID_JSON',
        message: 'Format JSON pada body permintaan tidak valid.',
      },
      400
    );
  }

  if (!body || !body.snapshot || !Array.isArray(body.stages)) {
    return jsonResponse(
      {
        error: 'INVALID_PAYLOAD',
        message: 'Body permintaan harus menyertakan data snapshot dan stages.',
      },
      400
    );
  }

  try {
    const result = await analyzeWaterWithGemini({
      snapshot: body.snapshot,
      stages: body.stages,
      recentHistory: Array.isArray(body.recentHistory) ? body.recentHistory : [],
    });

    return jsonResponse({
      origin: 'ai-powered',
      model: 'gemini-4-hydrogen',
      data: result,
    });
  } catch (error) {
    if (error instanceof GeminiUnavailableError) {
      return jsonResponse(
        {
          error: error.code,
          message: error.message,
        },
        error.status
      );
    }

    const message =
      error instanceof Error ? error.message : 'Terjadi kesalahan server saat analisis Gemini.';
    return jsonResponse(
      {
        error: 'GEMINI_UPSTREAM_ERROR',
        message,
      },
      502
    );
  }
}
