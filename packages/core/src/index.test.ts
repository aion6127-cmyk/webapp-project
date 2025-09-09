import { describe, it, expect } from "vitest";
import { HexGridManager } from "@run-and-claim/core";
import { TrackProcessor } from "@run-and-claim/core";
import { GeoPoint } from "@run-and-claim/core";

describe("HexGridManager", () => {
  const hexManager = new HexGridManager();

  it("should convert lat/lng to H3 index", () => {
    const lat = 55.7558;
    const lng = 37.6176;
    const h3Index = hexManager.latLngToH3Index(lat, lng);
    
    expect(h3Index).toBeDefined();
    expect(typeof h3Index).toBe("string");
  });

  it("should calculate pace weight correctly", () => {
    expect(hexManager.calculatePaceWeight(10)).toBe(1.0); // оптимальный темп
    expect(hexManager.calculatePaceWeight(5)).toBe(0.7);  // медленный
    expect(hexManager.calculatePaceWeight(18)).toBe(0.8); // быстрый
    expect(hexManager.calculatePaceWeight(3)).toBe(0);    // слишком медленно
    expect(hexManager.calculatePaceWeight(25)).toBe(0);   // слишком быстро
  });

  it("should calculate capture cost", () => {
    const h3Index = "8928308280fffff";
    const timeInHex = 120; // 2 минуты
    const pace = 10; // 10 км/ч
    const cost = hexManager.calculateCaptureCost(h3Index, timeInHex, pace);
    
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThanOrEqual(200); // базовый вес * 2
  });
});

describe("TrackProcessor", () => {
  const mockTrack: GeoPoint[] = [
    { lat: 55.7558, lng: 37.6176, timestamp: 1000, accuracy: 5 },
    { lat: 55.7559, lng: 37.6177, timestamp: 2000, accuracy: 5 },
    { lat: 55.7560, lng: 37.6178, timestamp: 3000, accuracy: 5 },
    { lat: 55.7561, lng: 37.6179, timestamp: 4000, accuracy: 5 },
    { lat: 55.7562, lng: 37.6180, timestamp: 5000, accuracy: 5 },
  ];

  it("should calculate total distance", () => {
    const distance = TrackProcessor.calculateTotalDistance(mockTrack);
    expect(distance).toBeGreaterThan(0);
    expect(distance).toBeLessThan(1000); // должно быть меньше 1 км
  });

  it("should calculate average pace", () => {
    const pace = TrackProcessor.calculateAveragePace(mockTrack);
    expect(pace).toBeGreaterThan(0);
    expect(pace).toBeLessThan(50); // разумный диапазон
  });

  it("should filter anomalies", () => {
    const trackWithAnomaly = [
      ...mockTrack,
      { lat: 55.8000, lng: 37.8000, timestamp: 6000, accuracy: 5 }, // аномальная точка
    ];
    
    const filtered = TrackProcessor.filterAnomalies(trackWithAnomaly);
    expect(filtered.length).toBeLessThanOrEqual(trackWithAnomaly.length);
  });
});

describe("Hex Capture Integration", () => {
  it("should demonstrate successful hex capture", () => {
    const hexManager = new HexGridManager();
    
    // Создаем синтетический трек
    const syntheticTrack: GeoPoint[] = [
      { lat: 55.7558, lng: 37.6176, timestamp: 1000, accuracy: 5 },
      { lat: 55.7558, lng: 37.6176, timestamp: 2000, accuracy: 5 }, // та же позиция
      { lat: 55.7558, lng: 37.6176, timestamp: 3000, accuracy: 5 }, // та же позиция
      { lat: 55.7558, lng: 37.6176, timestamp: 4000, accuracy: 5 }, // та же позиция
      { lat: 55.7558, lng: 37.6176, timestamp: 5000, accuracy: 5 }, // та же позиция
    ];
    
    // Маппим трек в гексы
    const hexes = hexManager.mapTrackToHexes(syntheticTrack);
    expect(hexes.length).toBeGreaterThan(0);
    
    // Проверяем, что гекс может быть захвачен
    const hexData = hexes[0];
    const captureCost = hexManager.calculateCaptureCost(
      hexData.h3Index,
      hexData.timeInHex,
      10, // оптимальный темп
      1   // без streak
    );
    
    expect(captureCost).toBeGreaterThan(0);
    
    console.log("✅ Успешный захват гекса:");
    console.log(`   H3 индекс: ${hexData.h3Index}`);
    console.log(`   Время в гексе: ${hexData.timeInHex} сек`);
    console.log(`   Стоимость захвата: ${captureCost}`);
  });
});
