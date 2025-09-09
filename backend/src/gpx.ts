import * as fs from 'fs';
import parse from 'gpx-parse';

export function parseGpxFile(filePath: string) {
  const gpxContent = fs.readFileSync(filePath, 'utf8');
  return parse(gpxContent);
}

export function readGpxCoordsFromFile(filePath: string) {
  const gpxContent = fs.readFileSync(filePath, 'utf8');
  const parsed = parse(gpxContent);
  return extractCoordinates(parsed);
}

export function readGpxCoordsFromBuffer(buffer: Buffer) {
  const gpxContent = buffer.toString('utf8');
  const parsed = parse(gpxContent);
  return extractCoordinates(parsed);
}

function extractCoordinates(parsed: any) {
  const coords: [number, number][] = [];
  
  if (parsed.tracks && parsed.tracks.length > 0) {
    for (const track of parsed.tracks) {
      if (track.segments && track.segments.length > 0) {
        for (const segment of track.segments) {
          if (segment.points && segment.points.length > 0) {
            for (const point of segment.points) {
              if (point.lat && point.lon) {
                coords.push([point.lat, point.lon]);
              }
            }
          }
        }
      }
    }
  }
  
  return coords;
}
