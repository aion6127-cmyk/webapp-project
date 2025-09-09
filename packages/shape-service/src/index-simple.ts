import express from 'express';

const app = express();

// Простой health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

// Простой тестовый endpoint
app.get('/api/test', (_req, res) => {
  res.json({ message: 'Server is working!' });
});

const port = process.env.PORT ? Number(process.env.PORT) : 3001;
app.listen(port, '0.0.0.0', () => {
  console.log(`[shape-service-simple] listening on http://0.0.0.0:${port}`);
  console.log(`[shape-service-simple] Android emulator: http://10.0.2.2:${port}`);
});
