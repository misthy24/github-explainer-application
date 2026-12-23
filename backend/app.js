import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import githubRoutes from './routes/github.js';
import aiRoutes from './routes/ai.js';
import { GitHubApiError } from './services/githubService.js';
import {
  GeminiServiceError,
  isGeminiConfigured,
  DEFAULT_MODEL,
} from './services/geminiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.resolve(__dirname, '..', 'frontend', 'dist');

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'RepoLens AI Backend',
    geminiConfigured: isGeminiConfigured(),
    githubTokenConfigured: Boolean(process.env.GITHUB_TOKEN?.trim()),
    model: DEFAULT_MODEL,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/repo', githubRoutes);
app.use('/api/ai', aiRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({
    error: 'API route not found.',
    code: 'ROUTE_NOT_FOUND',
  });
});

if (process.env.VERCEL !== '1' && fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
  app.use(express.static(frontendDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  app.use((_req, res) => {
    res.status(404).json({
      error: 'Route not found.',
      code: 'ROUTE_NOT_FOUND',
    });
  });
}

app.use((err, _req, res, _next) => {
  if (err instanceof GitHubApiError || err instanceof GeminiServiceError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  console.error('[RepoLens Backend Error]', err);
  return res.status(500).json({
    error: err?.message || 'Internal server error.',
    code: 'INTERNAL_ERROR',
  });
});

export default app;
