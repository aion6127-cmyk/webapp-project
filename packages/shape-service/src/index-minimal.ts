import express from 'express';

const app = express();

// Middleware для парсинга JSON
app.use(express.json());

// Простой health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

// Простой тестовый endpoint
app.get('/api/test', (_req, res) => {
  res.json({ message: 'Server is working!' });
});

// Endpoint для конвертации полилиний в полигоны
app.post('/api/shape/from-polyline', (req, res) => {
  const { polyline } = req.body || {};
  if (!polyline) {
    return res.status(400).json({ error: 'polyline required' });
  }

  try {
    // Простая заглушка - возвращаем тестовый полигон
    const testPolygon = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [25.2690, 54.6850],
          [25.2800, 54.6880], 
          [25.2840, 54.6794],
          [25.2729, 54.6789],
          [25.2690, 54.6850] // замкнутый
        ]]
      },
      properties: { source: 'minimal-shape-service' }
    };

    const testLine = {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [25.2690, 54.6850],
          [25.2800, 54.6880],
          [25.2840, 54.6794],
          [25.2729, 54.6789]
        ]
      },
      properties: { source: 'minimal-shape-service' }
    };

    res.json({
      type: 'FeatureCollection',
      features: [testPolygon, testLine]
    });
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

const port = process.env.PORT ? Number(process.env.PORT) : 3001;
app.listen(port, '0.0.0.0', () => {
  console.log(`[shape-service-minimal] listening on http://0.0.0.0:${port}`);
  console.log(`[shape-service-minimal] Android emulator: http://10.0.2.2:${port}`);
});
