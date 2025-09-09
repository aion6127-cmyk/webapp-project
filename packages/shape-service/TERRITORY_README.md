# Территория из трека + автослияние

## Новая функциональность

### POST /territories/from-track

Создает территорию из трека с автослиянием соседних территорий и резкой перешейков.

**Параметры (env):**
- `JOIN_DISTANCE_M=25` - расстояние для слияния территорий (м)
- `BRIDGE_CUT_M=30` - ширина перешейка для резки (м) 
- `SMOOTH_M=6` - сглаживание краев (м)
- `MIN_AREA_M2=120` - минимальная площадь территории (м²)

**Request:**
```json
{
  "userId": "user123",
  "coordinates": "55.763197422559074,38.67497993468458;55.76868385053223,38.68147838502982;..."
}
```

**Response:**
```json
{
  "territories": [
    {
      "id": "territory_123",
      "geometry": { "type": "Polygon", "coordinates": [...] },
      "area_m2": 1250.5,
      "merged_from": ["old_territory_1", "old_territory_2"],
      "updated_at": "2024-01-15T10:30:00Z"
    }
  ]
}
```

## Алгоритм

1. **Территория из трека**: concave hull → сглаживание → нормализация (outer-only)
2. **Слияние с соседними**: если пересечение/зазор < JOIN_DISTANCE → склеить
3. **Резка перешейков**: отрезать узкие перешейки шириной < 2*BRIDGE_CUT
4. **Фильтрация**: убрать территории площадью < MIN_AREA

## Тестирование

```bash
# Запустить сервер
npm run dev

# В другом терминале - тест
node test_territory.js
# Скопировать curl команду и выполнить
```

## Файлы

- `src/geo/territory.ts` - основная логика территории
- `src/routes/territories.ts` - API endpoint
- `src/storage/territoriesRepo.ts` - заглушка для БД (TODO)
- `test_territory.js` - тестовые данные

## TODO

Реализовать `getNeighborTerritoriesByUser` и `saveMergedTerritories` под вашу БД (Postgres/Mongo).

