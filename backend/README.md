# Run&Claim API

NestJS backend API for the Run&Claim territory capture game.

## 🏗️ Architecture

### Core Services
- **AntiCheatService**: Track sanitization and anomaly detection
- **HexCaptureService**: H3-based territory capture engine
- **DecayWorker**: Automatic decay of isolated hex cells
- **PrismaService**: Database ORM with PostgreSQL + PostGIS

### Key Features
- **H3 Hex Grid**: Global hexagonal territory system
- **Real-time Capture**: GPS track processing and hex claiming
- **Anti-cheat System**: Speed gates, teleport detection, growth caps
- **Safe Zones**: Protected areas with GeoJSON boundaries
- **Supply Lines**: Territory connectivity requirements
- **Automatic Decay**: Isolation-based territory reset

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL with PostGIS extension
- Redis server
- Environment variables configured

### Installation
```bash
# Install dependencies
npm install

# Generate Prisma client
npm run build

# Start development server
npm run start:dev
```

### Environment Setup
Copy `.env.example` to `.env` and configure:

```bash
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/runandclaim"
REDIS_URL="redis://localhost:6379"

# H3 Configuration
H3_RES=7

# Game Settings
NIGHT_BONUS_START=22:00
NIGHT_BONUS_END=06:00
PRIVACY_TRIM_METERS=400

# Anti-Cheat
HOURLY_GROWTH_CAP=1000

# Decay System
DECAY_ISOLATED_AFTER_HOURS=6

# API Configuration
PORT=3001
JWT_SECRET="your-secret-key"
```

## 📚 API Endpoints

### Authentication
- `POST /api/v1/auth/guest` - Create guest account
- `POST /api/v1/auth/email/request` - Request verification code
- `POST /api/v1/auth/email/verify` - Verify email with code

### Users
- `GET /api/v1/users/me` - Get current user profile
- `PATCH /api/v1/users/me` - Update user profile

### Runs
- `POST /api/v1/runs/start` - Start new run
- `POST /api/v1/runs/point` - Add GPS points (batch)
- `POST /api/v1/runs/finish` - Finish run and capture territory

### Territory
- `GET /api/v1/hex/summary` - Get hex territory data
- Query params: `bbox=west,south,east,north`

### Game Features
- `GET /api/v1/quests` - Available quests
- `GET /api/v1/leaderboard` - Rankings and scores
- `POST /api/v1/reports` - Submit reports

## 🔧 Development

### Database Operations
```bash
# Generate Prisma client
npm run build

# Push schema changes
npx prisma db push

# Seed database
npx prisma db seed

# Open Prisma Studio
npx prisma studio
```

### Testing
```bash
# Unit tests
npm run test

# Integration tests
npm run test:e2e

# Test coverage
npm run test:cov
```

### Code Quality
```bash
# Linting
npm run lint

# Formatting
npm run format

# Type checking
npm run build
```

## 🎯 Capture Engine

### Track Processing Flow
1. **GPS Points**: Raw location data from mobile app
2. **Anti-Cheat**: Sanitize and flag anomalies
3. **H3 Projection**: Map points to hexagonal cells
4. **Capture Logic**: Apply territory capture rules
5. **Database Update**: Store results and events

### H3 Resolution
- **Default**: Resolution 7 (~36km² cells)
- **Configurable**: Via `H3_RES` environment variable
- **Optimal**: Balance between detail and performance

### Capture Weight Calculation
```
Base Weight = Dwell Time × Average Pace Weight
Final Weight = Base Weight × Night Bonus × Base Cost Modifier × Streak Bonus
```

### Supply Line Rules
- **First Capture**: Always allowed (no existing territory)
- **Subsequent**: Must be adjacent to owned hexes
- **Isolation**: Cells without neighbors decay automatically

## 🛡️ Anti-Cheat System

### Speed Gate
- **Threshold**: 5.5 m/s (20 km/h)
- **Action**: Reject suspicious segments
- **Rationale**: Excludes vehicle-based movement

### Teleport Filter
- **Detection**: Impossible distance/time ratios
- **Threshold**: 100m in 10 seconds
- **Action**: Flag and skip segments

### Hourly Growth Cap
- **Default**: 1000 points per hour
- **Storage**: Redis-based tracking
- **Action**: Return 429 status on exceed

### Anomaly Flagging
- **Types**: speed_gate, teleport, accuracy_low
- **Metadata**: Detailed segment information
- **Audit**: Complete flag history in database

## 🔄 Decay Worker

### Automatic Processing
- **Schedule**: Every 10 minutes via cron
- **Logic**: Check for isolated hex cells
- **Threshold**: Configurable isolation time (default: 6 hours)

### Isolation Detection
- **Algorithm**: H3 neighbor analysis
- **Scope**: 1-hex distance neighbors
- **Ownership**: Same user/clan requirement

### Decay Actions
- **Reset**: Clear ownership and control score
- **Events**: Create 'decay' type HexEvent
- **Timing**: Update last modified timestamp

## 🗺️ Safe Zones

### Implementation
- **Storage**: GeoJSON polygons in database
- **Validation**: Turf.js point-in-polygon checks
- **Performance**: Spatial indexing for large datasets

### Configuration
- **Format**: Standard GeoJSON Polygon/MultiPolygon
- **Coordinates**: WGS84 lat/lng
- **Flexibility**: Support for complex boundaries

### Usage
- **Capture**: Automatically skip safe zone cells
- **Real-time**: Checked during every capture attempt
- **Audit**: Logged in capture summary

## 🧪 Testing

### Integration Tests
- **Capture Flow**: End-to-end territory capture
- **Synthetic Tracks**: Realistic GPS data generation
- **Database State**: Verify persistence and relationships

### Test Data
- **Users**: Test accounts with known IDs
- **Tracks**: Vilnius-based synthetic movements
- **Cleanup**: Automatic test data removal

### Running Tests
```bash
# Full test suite
npm test

# Specific test file
npm test -- capture.spec.ts

# Watch mode
npm run test:watch
```

## 📊 Monitoring

### Logging
- **Levels**: Error, Warn, Info, Debug
- **Format**: Structured JSON logging
- **Context**: Request IDs and user tracking

### Metrics
- **Capture Success**: Rate and volume
- **Anti-cheat Flags**: Anomaly detection rates
- **Decay Events**: Isolation and reset counts

### Health Checks
- **Database**: Connection and query performance
- **Redis**: Cache hit rates and latency
- **Services**: Individual service status

## 🔮 Future Enhancements

### Planned Features
- **Real-time Updates**: WebSocket territory changes
- **Advanced Analytics**: Territory heat maps and trends
- **Clan Warfare**: Inter-clan territory battles
- **Seasonal Events**: Time-limited capture bonuses

### Performance Optimizations
- **Spatial Indexing**: PostGIS spatial queries
- **Caching Strategy**: Redis-based result caching
- **Batch Processing**: Efficient bulk operations
- **Connection Pooling**: Database connection optimization

## 📄 License

This project is part of the Run&Claim application suite.
















