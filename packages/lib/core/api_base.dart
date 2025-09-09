import 'dart:io' show Platform;

/// Возвращает правильный baseURL для API в зависимости от платформы
String resolveApiBase() {
  const env = String.fromEnvironment('API_BASE_URL', defaultValue: '');
  if (env.isNotEmpty) return env;
  
  // Для всех платформ используем localhost:3001
  return 'http://localhost:3001';
}

/// Возвращает полный URL для hex grid API
String getHexGridUrl() {
  return '${resolveApiBase()}/api/v1/hex/summary.geojson';
}

/// Возвращает полный URL для hex boundary API
String getHexBoundaryUrl(String h3Index) {
  return '${resolveApiBase()}/api/v1/hex/boundary/$h3Index';
}
