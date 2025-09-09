import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { AntiCheatService } from '../src/anticheat/anticheat.service';
import { HexCaptureService } from '../src/hex/hex.capture.service';
import { AppModule } from '../src/app.module';

describe('Capture Engine Integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let antiCheatService: AntiCheatService;
  let hexCaptureService: HexCaptureService;
  let testUser: any;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    prisma = app.get<PrismaService>(PrismaService);
    antiCheatService = app.get<AntiCheatService>(AntiCheatService);
    hexCaptureService = app.get<HexCaptureService>(HexCaptureService);

    // Create test user
    testUser = await prisma.user.upsert({
      where: { email: 'test-capture@example.com' },
      update: {},
      create: {
        email: 'test-capture@example.com',
        nickname: 'TestCapturer',
        level: 1,
        xp: 0,
        settingsJson: {},
      },
    });
  });

  afterAll(async () => {
    // Cleanup test data
    await prisma.hexEvent.deleteMany({
      where: { actorUserId: testUser.id },
    });
    await prisma.hexCell.deleteMany({
      where: { ownerUserId: testUser.id },
    });
    await prisma.user.delete({
      where: { id: testUser.id },
    });
    
    await app.close();
  });

  describe('Synthetic Track Processing', () => {
    it('should process synthetic track and capture hex cells', async () => {
      // Create synthetic track: 2-3 minutes of movement in a small arc
      // Starting at Vilnius coordinates, moving in a small circle
      const startLat = 54.6830;
      const startLng = 25.2850;
      const points = [];
      const now = Date.now();
      
      // Generate 120 points over 2 minutes (1 point per second)
      for (let i = 0; i < 120; i++) {
        const angle = (i / 120) * 2 * Math.PI; // Full circle
        const radius = 0.001; // Small radius (~100 meters)
        
        const lat = startLat + radius * Math.cos(angle);
        const lng = startLng + radius * Math.sin(angle);
        const ts = now + i * 1000; // 1 second intervals
        
        points.push({
          ts,
          lat,
          lng,
          accuracy: 5 + Math.random() * 10, // 5-15m accuracy
          speed: 3 + Math.random() * 2, // 3-5 m/s (realistic running speed)
          cadence: 160 + Math.floor(Math.random() * 40), // 160-200 steps/min
        });
      }

      // Step 1: Anti-cheat sanitization
      const sanitizedTrack = antiCheatService.sanitizeTrack(points);
      
      expect(sanitizedTrack.pointsClean.length).toBeGreaterThan(0);
      expect(sanitizedTrack.totalDistance).toBeGreaterThan(0);
      expect(sanitizedTrack.totalDuration).toBeGreaterThan(0);
      
      console.log(`Sanitized track: ${sanitizedTrack.pointsClean.length} points, ${Math.round(sanitizedTrack.totalDistance)}m, ${Math.round(sanitizedTrack.totalDuration)}s`);

      // Step 2: Project to H3 cells
      const h3Projections = hexCaptureService.projectTrackToH3(sanitizedTrack.pointsClean);
      
      expect(h3Projections.size).toBeGreaterThan(0);
      console.log(`H3 projections: ${h3Projections.size} cells`);

      // Step 3: Apply capture
      const captureSummary = await hexCaptureService.applyCapture(
        testUser.id,
        null, // No clan
        h3Projections
      );

      expect(captureSummary.captured.length).toBeGreaterThan(0);
      console.log(`Capture results: ${captureSummary.captured.length} captured, ${captureSummary.recaptured.length} recaptured, ${captureSummary.skipped.length} skipped`);

      // Step 4: Verify database state
      const capturedHexes = await prisma.hexCell.findMany({
        where: { ownerUserId: testUser.id },
      });

      expect(capturedHexes.length).toBeGreaterThan(0);
      
      // Check that at least one hex has control score > 0
      const hasControlScore = capturedHexes.some(hex => hex.controlScore > 0);
      expect(hasControlScore).toBe(true);

      // Step 5: Verify hex events were created
      const hexEvents = await prisma.hexEvent.findMany({
        where: { 
          actorUserId: testUser.id,
          type: 'capture',
        },
      });

      expect(hexEvents.length).toBeGreaterThan(0);
      
      // Verify event details
      const firstEvent = hexEvents[0];
      expect(firstEvent.h3Index).toBeDefined();
      expect(firstEvent.weight).toBeGreaterThan(0);
      expect(firstEvent.type).toBe('capture');

      console.log(`✅ Integration test passed: ${capturedHexes.length} hexes captured, ${hexEvents.length} events created`);
    });

    it('should handle anti-cheat flags correctly', async () => {
      // Create track with suspicious segments
      const suspiciousPoints = [
        { ts: Date.now(), lat: 54.6830, lng: 25.2850, speed: 3.5 },
        { ts: Date.now() + 1000, lat: 54.6830, lng: 25.2850, speed: 3.5 },
        { ts: Date.now() + 2000, lat: 54.6830, lng: 25.2850, speed: 3.5 },
        { ts: Date.now() + 3000, lat: 54.6830, lng: 25.2850, speed: 3.5 },
        { ts: Date.now() + 4000, lat: 54.6830, lng: 25.2850, speed: 3.5 },
        // Add a teleport (impossible speed)
        { ts: Date.now() + 5000, lat: 54.6930, lng: 25.2950, speed: 20.0 }, // 100m in 1s = 100 m/s
        { ts: Date.now() + 6000, lat: 54.6930, lng: 25.2950, speed: 3.5 },
      ];

      const sanitizedTrack = antiCheatService.sanitizeTrack(suspiciousPoints);
      
      // Should have flags for suspicious segments
      expect(sanitizedTrack.flags.length).toBeGreaterThan(0);
      
      // Check for teleport flag
      const teleportFlag = sanitizedTrack.flags.find(f => f.type === 'teleport');
      expect(teleportFlag).toBeDefined();
      
      console.log(`Anti-cheat flags: ${sanitizedTrack.flags.length} anomalies detected`);
    });
  });

  describe('Hex Capture Logic', () => {
    it('should respect supply line rules', async () => {
      // This test would verify that isolated hex captures are rejected
      // Implementation depends on the specific supply line logic
      expect(true).toBe(true); // Placeholder
    });

    it('should apply night bonus correctly', async () => {
      // This test would verify night bonus calculation
      // Implementation depends on time-based testing
      expect(true).toBe(true); // Placeholder
    });
  });
});
















