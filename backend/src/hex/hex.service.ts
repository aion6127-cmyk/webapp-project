import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
// import { EventsService } from '../realtime/events.service';

type BBox = [number, number, number, number];

@Injectable()
export class HexService {
  constructor(
    private readonly prisma: PrismaService,
    // @Inject(forwardRef(() => EventsService))
    // private readonly eventsService: EventsService,
  ) {}

  async getSummaryByCentroid(bbox: BBox | null) {
    const where: any = {};
    if (bbox) {
      const [west, south, east, north] = bbox;
      where.AND = [
        { centroidLon: { gte: west } },
        { centroidLon: { lte: east } },
        { centroidLat: { gte: south } },
        { centroidLat: { lte: north } },
      ];
    }

    const [hexes, totalCount] = await Promise.all([
      this.prisma.hexCell.findMany({
        where,
        orderBy: { controlScore: 'desc' },
        take: 1000,
        select: {
          h3Index: true,
          baseCost: true,
          flags: true,
          ownerUserId: true,
          ownerClanId: true,
          controlScore: true,
          centroidLat: true,
          centroidLon: true,
          updatedAt: true,
        },
      }),
      this.prisma.hexCell.count({ where }),
    ]);

    return { hexes, totalCount };
  }

  async claimByCentroid(input: { lat: number; lon: number; value: number }) {
    const { lat, lon, value } = input;
    const qLat = Number(lat.toFixed(5));
    const qLon = Number(lon.toFixed(5));
    const key = `${qLat},${qLon}`;

    const result = await this.prisma.hexCell.upsert({
      where: { h3Index: key },
      create: {
        h3Index: key,
        baseCost: 100,
        flags: '',
        controlScore: value,
        centroidLat: qLat,
        centroidLon: qLon,
        updatedAt: new Date(),
      },
      update: {
        controlScore: { increment: value },
      },
      select: {
        h3Index: true,
        baseCost: true,
        flags: true,
        ownerUserId: true,
        ownerClanId: true,
        controlScore: true,
        centroidLat: true,
        centroidLon: true,
        updatedAt: true,
      },
    });

    // Отправляем real-time событие об изменении hex клетки
    // this.eventsService.emitHexClaimsUpdate(result);

    return result;
  }
}
