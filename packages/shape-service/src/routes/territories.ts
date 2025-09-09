import {Router} from 'express';
import * as turf from '@turf/turf';
import {parseLonLat, territoryFromTrack, splitSelfNecks, dissolveWithBridgeCut} from '../geo/territory';
import {getNeighborTerritoriesByUser, saveMergedTerritories} from '../storage/territoriesRepo';

const JOIN = Number(process.env.JOIN_DISTANCE_M ?? 20);
const CUT  = Number(process.env.BRIDGE_CUT_M ?? 70);
const SMOOTH = Number(process.env.SMOOTH_M ?? 6);
const MIN_AREA = Number(process.env.MIN_AREA_M2 ?? 150);
const OPENING_ITER = Number(process.env.OPENING_ITER ?? 2);

export const territoriesRouter = Router();

// Stateless эндпойнт для merge территорий
territoriesRouter.post('/merge', async (req,res,next)=>{
  try{
    const {
      coordinates, 
      existing = [], 
      params = {}
    } = req.body as {
      coordinates: string;
      existing?: turf.Feature<turf.Polygon>[];
      params?: {
        join?: number;
        cut?: number;
        smooth?: number;
        minArea?: number;
        openingIter?: number;
      };
    };

    if (!coordinates) return res.status(400).json({error:'coordinates required'});

    // Параметры с дефолтами
    const join = params.join ?? JOIN;
    const cut = params.cut ?? CUT;
    const smooth = params.smooth ?? SMOOTH;
    const minArea = params.minArea ?? MIN_AREA;
    const openingIter = params.openingIter ?? OPENING_ITER;

    console.log(`🔧 /territories/merge: join=${join}m, cut=${cut}m, smooth=${smooth}m, minArea=${minArea}m², openingIter=${openingIter}`);

    // 1) Парсим координаты трека
    const pts = parseLonLat(coordinates);
    if (pts.length < 3) return res.status(422).json({error:'not enough points'});

    // 2) Создаем базовую территорию из трека
    const base = territoryFromTrack(pts, {smooth});
    console.log(`🔧 Base territory area: ${Math.round(turf.area(turf.toMercator(base)))}m²`);

    // 3) Разрезаем собственные перешейки
    const baseParts = splitSelfNecks(base, cut, minArea);
    console.log(`🔧 Base parts after splitSelfNecks: ${baseParts.length}`);

    // 4) Подготавливаем соседние территории
    const neighbors = existing.filter(f => f.geometry.type === 'Polygon') as turf.Feature<turf.Polygon>[];
    console.log(`🔧 Existing neighbors: ${neighbors.length}`);

    // 5) Merge + bridge-cut
    const result = dissolveWithBridgeCut(baseParts, neighbors, {
      join, 
      cut, 
      minArea, 
      openingIter
    });

    // 6) Вычисляем метрики
    const areas = result.map(p => Math.round(turf.area(turf.toMercator(p))));

    console.log(`🔧 Final result: ${result.length} territories, areas=[${areas.join(', ')}]m²`);

    res.json({
      features: result,
      metrics: {
        splitInto: result.length,
        areas: areas
      }
    });
  } catch(e){ 
    console.error('Error in /territories/merge:', e);
    next(e); 
  }
});

territoriesRouter.post('/from-track', async (req,res,next)=>{
  try{
    const {userId, coordinates} = req.body as {userId:string, coordinates:string};
    if (!userId || !coordinates) return res.status(400).json({error:'userId and coordinates required'});

    const pts = parseLonLat(coordinates);
    if (pts.length < 3) return res.status(422).json({error:'not enough points'});

    // территория из трека
    const base = territoryFromTrack(pts, {smooth: SMOOTH});

    // соседи в радиусе (для эффективности)
    const neighbors = await getNeighborTerritoriesByUser(userId, base, {radiusMeters: JOIN*2});

    // dissolve + bridge-cut
    const parts = dissolveWithBridgeCut([base], neighbors, {join: JOIN, cut: CUT, minArea: MIN_AREA, openingIter: OPENING_ITER});

    // сохранить: каждая часть — отдельная территория (repo внутри делает транзакцию и merged_from)
    const result = await saveMergedTerritories(userId, parts, neighbors);

    res.json(result);
  } catch(e){ next(e); }
});