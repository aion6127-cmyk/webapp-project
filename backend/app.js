const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: ['http://localhost:8080', 'http://localhost:5173', 'http://10.0.2.2:3001', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

// In-memory storage
const routes = new Map();

// Database connection
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// In-memory users (fallback)
const inMemoryUsers = [
  { id: 'user-1', email: 'admin@runandclaim.ru', name: 'Admin' }
];

// Auth
app.post("/api/v1/auth/login", (req, res) => {
  console.log('Auth request received:', req.body);
  const { email, password } = req.body;
  
  // Добавим новые учетные данные
  if ((email === 'admin@runandclaim.com' && password === 'admin123') ||
      (email === 'insperative@yandex.ru' && password === 'secret')) {
    
    const userData = { 
      id: 'user-1', 
      email, 
      name: 'Admin', 
      role: 'ADMIN',
      status: 'ACTIVE'
    };
    
    const response = { 
      token: 'fake-jwt-token-' + Date.now(), 
      user: userData
    };
    
    console.log('Auth successful, sending response:', response);
    res.json(response);
  } else {
    console.log('Auth failed: invalid credentials');
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

// Google Auth
app.post("/auth/google", async (req, res) => {
  console.log('Google Auth request received:', req.body);
  const { idToken } = req.body;
  
  if (!idToken) {
    console.log('Google Auth failed: no idToken provided');
    return res.status(400).json({ error: 'No idToken provided' });
  }
  
  try {
    // Извлекаем email из токена
    let email = 'user-' + Date.now() + '@gmail.com';
    let name = 'Google User ' + Date.now();
    
    try {
      // Пытаемся извлечь информацию из токена
      const parts = idToken.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
        if (payload.email) email = payload.email;
        if (payload.name) name = payload.name;
      }
    } catch (e) {
      console.error('Error extracting data from token:', e);
    }
    
    console.log('Extracted from token - email:', email, 'name:', name);
    
    // Всегда возвращаем фиксированный цвет для тестирования
    const randomColor = () => '#9C0F62';
    
    // Создаем или обновляем пользователя в базе
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name,
        googleId: Date.now().toString(),
        status: 'ACTIVE',
        provider: 'GOOGLE',
        lastLoginAt: new Date()
      },
      create: {
        email,
        name,
        role: 'USER',
        googleId: Date.now().toString(),
        status: 'ACTIVE',
        provider: 'GOOGLE',
        color: randomColor(),
        lastLoginAt: new Date()
      }
    });
    
    const response = { 
      token: 'fake-google-jwt-token-' + Date.now(), 
      refreshToken: 'fake-refresh-token-' + Date.now(),
      user: {
        id: user.id, 
        email: user.email, 
        name: user.name,
        nickname: user.name, // добавляем nickname
        role: user.role,
        status: user.status,
        color: "#9C0F62",
        provider: user.provider,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        avatarUrl: user.avatarUrl,
        level: 1,
        xp: 0,
        settings: {},
        lastTerritories: JSON.stringify([
          {
            "h3Index": "89283082ad7ffff",
            "coordinates": [
              [37.620, 55.753],
              [37.621, 55.754],
              [37.622, 55.753],
              [37.621, 55.752],
              [37.620, 55.753]
            ]
          }
        ])
      },
      // Для совместимости с мобильным приложением
      accessToken: 'fake-google-jwt-token-' + Date.now()
    };
    
    console.log('Google Auth successful, saving user to DB:', user.id);
    res.status(201).json(response);
  } catch (error) {
    console.error('Google Auth error:', error);
    res.status(500).json({ error: 'Authentication failed', message: error.message });
  }
});

// Routes
app.get("/api/v1/users", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    
    // Try to get users from database
    const dbUsers = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' }
    });
    
    if (dbUsers.length > 0) {
      const users = dbUsers.map(u => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        status: u.status,
        color: u.color,
        provider: u.provider,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString()
      }));
      
      res.json({
        items: users,
        total: users.length,
        page,
        pageSize
      });
    } else {
      // Fallback to in-memory users
      const users = inMemoryUsers.map(u => ({ 
        ...u, 
        routeCount: 0,
        role: 'ADMIN',
        status: 'ACTIVE',
        color: '#1890ff',
        provider: 'LOCAL',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }));
      
      res.json({
        items: users,
        total: users.length,
        page,
        pageSize
      });
    }
  } catch (error) {
    console.error('Database error:', error);
    // Fallback to in-memory users
    const users = inMemoryUsers.map(u => ({ 
      ...u, 
      routeCount: 0,
      role: 'ADMIN',
      status: 'ACTIVE',
      color: '#1890ff',
      provider: 'LOCAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));
    
    res.json({
      items: users,
      total: users.length,
      page,
      pageSize
    });
  }
});

// Get current user (for mobile app)
app.get("/api/v1/users/me", async (req, res) => {
  try {
    console.log('Getting current user (me)');
    
    // Try to get the first user from database
    const dbUsers = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 1
    });
    
    if (dbUsers.length > 0) {
      const user = dbUsers[0];
      const userRoutes = await prisma.run.findMany({
        where: { userId: user.id },
        select: { id: true }
      });
      
      res.json({
        id: user.id,
        email: user.email,
        nickname: user.nickname || user.name || 'User',
        avatarUrl: user.avatarUrl,
        color: user.color || '#9C0F62',
        level: user.level || 1,
        xp: user.xp || 0,
        role: user.role || 'USER',
        status: user.status || 'ACTIVE',
        provider: user.provider || 'LOCAL',
        routeCount: userRoutes.length,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString()
      });
    } else {
      // Fallback to in-memory user
      const user = inMemoryUsers[0];
      const userRoutes = Array.from(routes.values()).filter(r => r.userId === user.id);
      
      res.json({
        id: user.id,
        email: user.email,
        nickname: user.name || 'Admin',
        avatarUrl: null,
        color: '#9C0F62',
        level: 1,
        xp: 0,
        role: 'ADMIN',
        status: 'ACTIVE',
        provider: 'LOCAL',
        routeCount: userRoutes.length,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('Error getting current user:', error);
    // Fallback to in-memory user
    const user = inMemoryUsers[0];
    const userRoutes = Array.from(routes.values()).filter(r => r.userId === user.id);
    
    res.json({
      id: user.id,
      email: user.email,
      nickname: user.name || 'Admin',
      avatarUrl: null,
      color: '#9C0F62',
      level: 1,
      xp: 0,
      role: 'ADMIN',
      status: 'ACTIVE',
      provider: 'LOCAL',
      routeCount: userRoutes.length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
});

// Admin endpoint for user details
app.get("/api/v1/users/admin/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    console.log(`Admin requesting user details for: ${userId}`);
    
    // Try to get user from database
    const dbUser = await prisma.user.findUnique({
      where: { id: userId }
    });
    
    if (dbUser) {
      // Get user routes count
      const userRoutes = await prisma.run.findMany({
        where: { userId: userId },
        select: { id: true }
      });
      
      res.json({
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        nickname: dbUser.nickname,
        role: dbUser.role,
        status: dbUser.status,
        avatarUrl: dbUser.avatarUrl,
        color: dbUser.color,
        level: dbUser.level,
        xp: dbUser.xp,
        provider: dbUser.provider,
        emailVerified: dbUser.emailVerified,
        lastLoginAt: dbUser.lastLoginAt,
        routeCount: userRoutes.length,
        createdAt: dbUser.createdAt.toISOString(),
        updatedAt: dbUser.updatedAt.toISOString()
      });
    } else {
      // Fallback to in-memory users
      const user = inMemoryUsers.find(u => u.id === userId);
      if (!user) return res.status(404).json({ error: "User not found" });
      
      const userRoutes = Array.from(routes.values()).filter(r => r.userId === userId);
      
      res.json({
        ...user,
        role: 'ADMIN',
        status: 'ACTIVE', 
        color: '#1890ff',
        provider: 'LOCAL',
        routeCount: userRoutes.length,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('Error getting admin user details:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin endpoint for updating user details
app.patch("/api/v1/users/admin/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const updateData = req.body;
    console.log(`Admin updating user ${userId}:`, updateData);
    
    // Try to update user in database
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(updateData.name && { name: updateData.name }),
        ...(updateData.nickname && { nickname: updateData.nickname }),
        ...(updateData.email && { email: updateData.email }),
        ...(updateData.role && { role: updateData.role }),
        ...(updateData.status && { status: updateData.status }),
        ...(updateData.color && { color: updateData.color }),
        ...(updateData.level && { level: updateData.level }),
        ...(updateData.xp && { xp: updateData.xp }),
        updatedAt: new Date()
      }
    });
    
    // Get user routes count
    const userRoutes = await prisma.run.findMany({
      where: { userId: userId },
      select: { id: true }
    });
    
    res.json({
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      nickname: updatedUser.nickname,
      role: updatedUser.role,
      status: updatedUser.status,
      avatarUrl: updatedUser.avatarUrl,
      color: updatedUser.color,
      level: updatedUser.level,
      xp: updatedUser.xp,
      provider: updatedUser.provider,
      emailVerified: updatedUser.emailVerified,
      lastLoginAt: updatedUser.lastLoginAt,
      routeCount: userRoutes.length,
      createdAt: updatedUser.createdAt.toISOString(),
      updatedAt: updatedUser.updatedAt.toISOString()
    });
  } catch (error) {
    console.error('Error updating admin user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get("/api/v1/users/:userId", (req, res) => {
  const user = inMemoryUsers.find(u => u.id === req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  
  const userRoutes = Array.from(routes.values()).filter(r => r.userId === req.params.userId);
  console.log(`User ${req.params.userId} has ${userRoutes.length} routes:`, userRoutes.map(r => r.id));
  
  res.json({
    ...user,
    role: 'ADMIN',
    status: 'ACTIVE', 
    color: '#1890ff',
    provider: 'LOCAL',
    routeCount: userRoutes.length,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
});

app.get("/api/v1/users/:userId/routes", (req, res) => {
  try {
    const { userId } = req.params;
    const userRoutes = Array.from(routes.values())
        .filter(route => route.userId === userId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.json(userRoutes.map(route => ({
      id: route.id,
      coordinates: route.coordsLine || route.coordinates || '',
      distanceKm: route.distance || route.distanceKm || 0,
      createdAt: route.createdAt
    })));
  } catch (error) {
    console.error("Routes error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/api/v1/users/:userId/routes", (req, res) => {
  try {
    const { userId } = req.params;
    const { coordinates, distanceKm, source = 'gpx' } = req.body;
    
    if (!coordinates) {
      return res.status(400).json({ error: "coordinates required" });
    }
    
        const routeId = `route-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const route = {
      id: routeId,
      userId,
      coordsLine: coordinates,
      coordinates,
      distance: distanceKm || 0,
      distanceKm: distanceKm || 0,
      source,
      createdAt: new Date().toISOString()
    };
    
    // Save to memory
    routes.set(routeId, route);
    
    console.log(`✅ Route created: ${routeId} for user ${userId}`);
    res.json(route);
  } catch (error) {
    console.error("Create route error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.delete("/api/v1/users/:userId/routes/:routeId", (req, res) => {
  try {
    const { routeId } = req.params;
    
    if (routes.has(routeId)) {
      routes.delete(routeId);
      console.log(`✅ Route deleted: ${routeId}`);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Route not found" });
    }
  } catch (error) {
    console.error("Delete route error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GPX upload endpoint
app.post("/api/v1/users/:userId/routes/gpx", (req, res) => {
  try {
    const { userId } = req.params;
    console.log(`📁 GPX upload request for user: ${userId}`);
    
    // For now, return a mock response since we don't have file upload middleware
    // In a real implementation, you would use multer or similar middleware
    const mockRoute = {
      id: `gpx-${Date.now()}`,
      userId: userId,
      name: 'Uploaded GPX Route',
      coordinates: [
        [37.6173, 55.7558], // Moscow coordinates as example
        [37.6183, 55.7568],
        [37.6193, 55.7578]
      ],
      distanceKm: 1.2,
      source: 'gpx',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Save to memory
    routes.set(mockRoute.id, mockRoute);
    
    console.log(`✅ GPX route created: ${mockRoute.id} for user ${userId}`);
    res.json(mockRoute);
  } catch (error) {
    console.error("GPX upload error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update current user profile (for mobile app)
app.patch("/api/v1/users/me", async (req, res) => {
  try {
    console.log('Updating current user profile:', req.body);
    
    const { nickname, avatarUrl, color, settings } = req.body;
    
    // Try to update user in database
    const dbUsers = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 1
    });
    
    if (dbUsers.length > 0) {
      const user = dbUsers[0];
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(nickname && { nickname }),
          ...(avatarUrl && { avatarUrl }),
          ...(color && { color }),
          ...(settings && { settingsJson: JSON.stringify(settings) }),
          updatedAt: new Date()
        }
      });
      
      res.json({
        id: updatedUser.id,
        email: updatedUser.email,
        nickname: updatedUser.nickname || updatedUser.name || 'User',
        avatarUrl: updatedUser.avatarUrl,
        color: updatedUser.color || '#9C0F62',
        level: updatedUser.level || 1,
        xp: updatedUser.xp || 0,
        role: updatedUser.role || 'USER',
        status: updatedUser.status || 'ACTIVE',
        provider: updatedUser.provider || 'LOCAL',
        createdAt: updatedUser.createdAt.toISOString(),
        updatedAt: updatedUser.updatedAt.toISOString()
      });
    } else {
      // Fallback - return current in-memory user
      const user = inMemoryUsers[0];
      res.json({
        id: user.id,
        email: user.email,
        nickname: nickname || user.name || 'Admin',
        avatarUrl: avatarUrl || null,
        color: color || '#9C0F62',
        level: 1,
        xp: 0,
        role: 'ADMIN',
        status: 'ACTIVE',
        provider: 'LOCAL',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

const port = process.env.PORT || process.env.API_PORT || 8800;
app.listen(port, "0.0.0.0", () => {
  console.log(`🚀 Simple API running on port ${port}`);
});
