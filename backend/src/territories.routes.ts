import * as path from 'path';
import { Router } from 'express';
const multer = require('multer');
import { readGpxCoordsFromFile, readGpxCoordsFromBuffer } from './gpx';
import { buildTerritoryFromCoords } from './shapeClient';
import { PrismaClient } from '@prisma/client';

const r = Router();
const upload = multer({ storage: multer.memoryStorage() });
const prisma = new PrismaClient();

type Row = {
  id: string;
  userId: string;
  name: string;
  color: string;
  polygon: any;
  bbox?: number[];
  createdAt: number;
};
const store: { territories: Row[] } = (global as any).__MEM__ || { territories: [] };
(global as any).__MEM__ = store;

const genId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export async function loadTwoDemoTerritories() {
  store.territories.length = 0;

  // Получаем цвета пользователей из БД
  const users = await prisma.user.findMany({ 
    where: { id: { in: ['u1', 'u2'] } },
    select: { id: true, color: true }
  });
  const userColors = Object.fromEntries(users.map(u => [u.id, u.color]));

  const items = [
    { userId: 'u1', name: 'Маршрут U1', color: userColors['u1'] || '#00BCD4', file: path.resolve(process.cwd(), 'routes_gpx/user1.gpx') },
    { userId: 'u2', name: 'Маршрут U2', color: userColors['u2'] || '#34C759', file: path.resolve(process.cwd(), 'routes_gpx/user2.gpx') },
  ];

  for (const it of items) {
    try {
      const coords = await readGpxCoordsFromFile(it.file);
      if (coords.length < 3) { console.warn('GPX too short:', it.file); continue; }
      const feat: any = await buildTerritoryFromCoords(coords, {
        userId: it.userId, name: it.name, color: it.color,
      });
      store.territories.push({
        id: genId(), userId: it.userId, name: it.name, color: it.color,
        polygon: feat, createdAt: Date.now(),
      });
    } catch (e) {
      console.error('Demo load failed for', it.file, e);
    }
  }

  console.log('Demo loaded:', store.territories.map(t => `${t.userId}:${t.name}`).join(', '));
}

r.post('/api/v1/territories', upload.single('gpx'), async (req: any, res: any) => {
  try {
    const { userId, name, color } = req.body as any;
    if (!userId) return res.status(400).json({ error: 'userId required' });
    if (!color)  return res.status(400).json({ error: 'color required' });
    if (!req.file) return res.status(400).json({ error: 'gpx file required' });

    const coords = await readGpxCoordsFromBuffer(req.file.buffer);
    if (coords.length < 3) return res.status(400).json({ error: 'track too short' });

    const feat: any = await buildTerritoryFromCoords(coords, { userId, name: name || 'Территория', color });

    const row: Row = {
      id: genId(), userId, name: feat.properties?.name || name || 'Территория', color,
      polygon: feat, createdAt: Date.now(),
    };
    store.territories.push(row);

    res.json({ id: row.id, userId: row.userId, name: row.name, color: row.color, polygon: row.polygon });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

r.get('/api/v1/territories', (_req: any, res: any) => {
  const fc: any = {
    type: 'FeatureCollection',
    features: store.territories.map(t => ({
      ...t.polygon,
      properties: { ...(t.polygon.properties||{}), id: t.id }
    })),
  };
  res.json(fc);
});

export default r;
