import {Router} from 'express';
import * as turf from '@turf/turf';
import {parseLonLat, territoryFromTrack, dissolveWithBridgeCut} from '../geo/territory';

export const debugRouter = Router();

debugRouter.post('/bridge-cut', (req,res)=>{
  try {
    const {base, neighbors} = req.body as {
      base: string,           // "lat,lon;..."
      neighbors?: string[];   // массив строк
    };
    
    if (!base) {
      return res.status(400).json({error: 'base coordinates required'});
    }

    console.log('🔍 Debug bridge-cut test:');
    console.log('  base:', base.substring(0, 100) + '...');
    console.log('  neighbors:', neighbors?.length || 0);

    const basePoly = territoryFromTrack(parseLonLat(base));
    const neighPolys = (neighbors ?? []).map(s => territoryFromTrack(parseLonLat(s)));
    
    console.log('  basePoly area:', Math.round(turf.area(basePoly)), 'm²');
    console.log('  neighbors areas:', neighPolys.map(p => Math.round(turf.area(p))));

    const parts = dissolveWithBridgeCut(basePoly, neighPolys, {join:25, cut:70, minArea:150});
    
    console.log('  result parts:', parts.length);
    console.log('  result areas:', parts.map(p => Math.round(turf.area(p))));

    res.json({
      success: true,
      parts: parts.length,
      areas: parts.map(p => Math.round(turf.area(p))),
      geometries: parts.map(p => p.geometry)
    });
  } catch (e: any) {
    console.error('Debug bridge-cut error:', e);
    res.status(500).json({error: e.message});
  }
});

// Простой тест с двумя близкими полигонами
debugRouter.post('/test-two-polygons', (req,res)=>{
  try {
    // Создаем два близких полигона с узким перешейком
    const poly1 = turf.polygon([[
      [37.6, 55.7],
      [37.61, 55.7], 
      [37.61, 55.71],
      [37.6, 55.71],
      [37.6, 55.7]
    ]]);
    
    const poly2 = turf.polygon([[
      [37.62, 55.7],
      [37.63, 55.7],
      [37.63, 55.71], 
      [37.62, 55.71],
      [37.62, 55.7]
    ]]);

    console.log('🔍 Test two polygons with bridge-cut:');
    console.log('  poly1 area:', Math.round(turf.area(poly1)), 'm²');
    console.log('  poly2 area:', Math.round(turf.area(poly2)), 'm²');

    const parts = dissolveWithBridgeCut(poly1, [poly2], {join:25, cut:70, minArea:150});
    
    console.log('  result parts:', parts.length);
    console.log('  result areas:', parts.map(p => Math.round(turf.area(p))));

    res.json({
      success: true,
      parts: parts.length,
      areas: parts.map(p => Math.round(turf.area(p))),
      geometries: parts.map(p => p.geometry)
    });
  } catch (e: any) {
    console.error('Test two polygons error:', e);
    res.status(500).json({error: e.message});
  }
});

