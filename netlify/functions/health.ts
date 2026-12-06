import { isGeminiKeyConfigured } from '../../server/analyzeWater';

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
  if (req.method !== 'GET') {
    return jsonResponse(
      { error: 'METHOD_NOT_ALLOWED', message: 'Gunakan metode GET.' },
      405
    );
  }

  return jsonResponse({
    ok: true,
    service: 'AquaSentinel AI Backend (Netlify Functions)',
    geminiConfigured: isGeminiKeyConfigured(),
    timestamp: new Date().toISOString(),
  });
}
