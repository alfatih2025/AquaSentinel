import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GeminiUnavailableError,
  analyzeWaterWithGemini,
  isGeminiKeyConfigured,
  type AnalyzeRequestPayload,
} from './server/analyzeWater';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'AquaSentinel AI Backend',
      geminiConfigured: isGeminiKeyConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const body = req.body as Partial<AnalyzeRequestPayload> | undefined;
      if (!body || !body.snapshot || !Array.isArray(body.stages)) {
        res.status(400).json({
          error: 'INVALID_PAYLOAD',
          message: 'Body permintaan harus menyertakan data snapshot dan stages.',
        });
        return;
      }

      const result = await analyzeWaterWithGemini({
        snapshot: body.snapshot,
        stages: body.stages,
        recentHistory: Array.isArray(body.recentHistory) ? body.recentHistory : [],
      });

      res.json({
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
        error instanceof Error ? error.message : 'Terjadi kesalahan server saat analisis Gemini.';
      console.error('Gemini analysis error:', message);
      res.status(502).json({
        error: 'GEMINI_UPSTREAM_ERROR',
        message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AquaSentinel AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
