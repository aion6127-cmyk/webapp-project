import express from 'express';
import { buildAreaFromTrack } from './route-to-area';
import { decodeGooglePolyline, parseGPXtoPoints } from './geo-utils';
import type { BuildOptions } from './types';

export const router = express.Router();

// Тела: GPX — как text/xml, polyline — как JSON
router.use(express.text({ type: ['application/gpx+xml', 'text/xml'], limit: '10mb' }));
router.use(express.json({ limit: '5mb' }));
router.use(express.raw({ limit: '10mb' }));

// Health
router.get('/health', (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

// Простые заглушки для совместимости с админкой
router.post('/gpx/simplify', (req, res) => {
  res.status(422).json({ error: 'shape processing not available' });
});

router.post('/simplify', (req, res) => {
  res.status(422).json({ error: 'shape processing not available' });
});

router.post('/route/simplify', (req, res) => {
  res.status(422).json({ error: 'shape processing not available' });
});

router.post('/gpx', (req, res) => {
  res.status(422).json({ error: 'shape processing not available' });
});

// POST /api/shape/from-polyline { polyline, options? }
router.post('/shape/from-polyline', (req, res) => {
  const { polyline, options } = (req.body || {}) as { polyline?: string; options?: BuildOptions };
  if (!polyline) return res.status(400).json({ error: 'polyline required' });

  try {
    const pts = decodeGooglePolyline(polyline);
    const { polygon, line } = buildAreaFromTrack(pts, options);
    res.json({ type: 'FeatureCollection', features: [polygon, line] });
  } catch (e: any) {
    res.status(422).json({ error: e?.message ?? 'Failed to build shape' });
  }
});

// POST /api/shape/from-gpx (raw GPX/XML в body)
router.post('/shape/from-gpx', (req, res) => {
  const xml = req.body;
  if (typeof xml !== 'string' || !xml.trim().startsWith('<')) {
    return res.status(400).json({ error: 'raw GPX/XML required as text body' });
  }
  try {
    const pts = parseGPXtoPoints(xml);
    const { polygon, line } = buildAreaFromTrack(pts, { bufferWidthM: 40, polygonSimplifyTolM: 16, targetVertices: 4 });
    res.json({ type: 'FeatureCollection', features: [polygon, line] });
  } catch (e: any) {
    res.status(422).json({ error: e?.message ?? 'Failed to build shape' });
  }
});

