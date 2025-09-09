import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { haversine } from '../utils/geo';

export interface RunPointInput {
  ts: number;
  lat: number;
  lng: number;
  accuracy?: number;
  speed?: number;
  cadence?: number;
}

export interface SanitizedPoint extends RunPointInput {
  originalIndex: number;
}

export interface AnomalyFlag {
  ts: number;
  type: 'speed_gate' | 'teleport' | 'accuracy_low';
  meta: Record<string, any>;
}

export interface SanitizedTrack {
  pointsClean: SanitizedPoint[];
  flags: AnomalyFlag[];
  totalDistance: number;
  totalDuration: number;
}

@Injectable()
export class AntiCheatService {
  private readonly speedGateThreshold: number;
  private readonly teleportDistanceThreshold: number;
  private readonly teleportTimeThreshold: number;
  private readonly hourlyGrowthCapLimit: number;

  constructor(private configService: ConfigService) {
    this.speedGateThreshold = 5.5; // m/s (about 20 km/h)
    this.teleportDistanceThreshold = 100; // meters
    this.teleportTimeThreshold = 10; // seconds
    this.hourlyGrowthCapLimit = this.configService.get<number>('HOURLY_GROWTH_CAP', 1000);
  }

  /**
   * Sanitize track by removing anomalies and flagging suspicious segments
   */
  sanitizeTrack(
    points: RunPointInput[],
    cfg?: {
      speedGateThreshold?: number;
      teleportDistanceThreshold?: number;
      teleportTimeThreshold?: number;
    }
  ): SanitizedTrack {
    if (points.length < 2) {
      return {
        pointsClean: points.map((p, i) => ({ ...p, originalIndex: i })),
        flags: [],
        totalDistance: 0,
        totalDuration: 0,
      };
    }

    const config = {
      speedGateThreshold: cfg?.speedGateThreshold ?? this.speedGateThreshold,
      teleportDistanceThreshold: cfg?.teleportDistanceThreshold ?? this.teleportDistanceThreshold,
      teleportTimeThreshold: cfg?.teleportTimeThreshold ?? this.teleportTimeThreshold,
    };

    const flags: AnomalyFlag[] = [];
    const cleanPoints: SanitizedPoint[] = [];
    let totalDistance = 0;
    let totalDuration = 0;

    // Add first point
    cleanPoints.push({ ...points[0], originalIndex: 0 });

    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      
      const distance = haversine(prev, curr);
      const duration = (curr.ts - prev.ts) / 1000; // Convert to seconds
      const speed = distance / duration;

      // Speed gate check
      if (speed > config.speedGateThreshold) {
        flags.push({
          ts: curr.ts,
          type: 'speed_gate',
          meta: {
            speed: speed,
            threshold: config.speedGateThreshold,
            distance,
            duration,
            segmentIndex: i,
          },
        });
        continue; // Skip this point
      }

      // Teleport filter
      if (distance > config.teleportDistanceThreshold && duration < config.teleportTimeThreshold) {
        flags.push({
          ts: curr.ts,
          type: 'teleport',
          meta: {
            distance,
            duration,
            speed,
            threshold: config.teleportDistanceThreshold,
            segmentIndex: i,
          },
        });
        continue; // Skip this point
      }

      // Accuracy check (optional)
      if (curr.accuracy && curr.accuracy > 50) {
        flags.push({
          ts: curr.ts,
          type: 'accuracy_low',
          meta: {
            accuracy: curr.accuracy,
            segmentIndex: i,
          },
        });
        // Don't skip, just flag
      }

      // Point passed all checks
      cleanPoints.push({ ...curr, originalIndex: i });
      totalDistance += distance;
      totalDuration += duration;
    }

    return {
      pointsClean: cleanPoints,
      flags,
      totalDistance,
      totalDuration,
    };
  }

  /**
   * Check if user has exceeded hourly growth cap
   */
  async checkGrowthCap(userId: string, addedScore: number): Promise<boolean> {
    // TODO: Implement Redis-based hourly tracking
    // For now, return true (allow) - this should be implemented with Redis
    
    // Mock implementation:
    // const key = `hourly_growth:${userId}:${Math.floor(Date.now() / 3600000)}`;
    // const current = await redis.get(key) || 0;
    // const newTotal = current + addedScore;
    // if (newTotal > this.hourlyGrowthCapLimit) return false;
    // await redis.setex(key, 3600, newTotal);
    // return true;
    
    return true;
  }

  /**
   * Get anti-cheat configuration
   */
  getConfig() {
    return {
      speedGateThreshold: this.speedGateThreshold,
      teleportDistanceThreshold: this.teleportDistanceThreshold,
      teleportTimeThreshold: this.teleportTimeThreshold,
      hourlyGrowthCap: this.hourlyGrowthCapLimit,
    };
  }
}
