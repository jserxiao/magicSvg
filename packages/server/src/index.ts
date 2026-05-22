import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import generateRouter from './routes/generate.js';
import settingsRouter from './routes/settings.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    provider: process.env.LLM_PROVIDER || 'openai',
  });
});

// Settings API
app.use('/api/settings', settingsRouter);

// Generate SVG routes
app.use('/api/generate', generateRouter);

// Global error handler — catch JSON parse errors and other unhandled errors
app.use((err: Error & { status?: number; type?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // body-parser throws SyntaxError when JSON is invalid
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    res.status(400).json({ error: '请求体 JSON 格式错误' });
    return;
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`🚀 MagicSVG Server running at http://localhost:${PORT}`);
  console.log(`📡 LLM Provider: ${process.env.LLM_PROVIDER || 'openai'}`);
});
