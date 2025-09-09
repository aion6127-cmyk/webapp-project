/**
 * Аварийные учетные данные для доступа в админ-панель
 * Используются когда API недоступен или в случае проблем с авторизацией
 */

export const EMERGENCY_CREDENTIALS = {
  email: 'admin@runandclaim.com',
  password: 'admin123',
  userData: {
    id: 'admin-emergency',
    email: 'admin@runandclaim.com',
    name: 'Admin',
    role: 'ADMIN'
  },
  token: 'fake-jwt-token-for-admin-access'
};

/**
 * Проверяет, являются ли предоставленные учетные данные аварийными
 */
export const isEmergencyCredentials = (email: string, password: string): boolean => {
  return email === EMERGENCY_CREDENTIALS.email && password === EMERGENCY_CREDENTIALS.password;
};

/**
 * Проверяет, является ли email допустимым для аварийного входа
 */
export const isValidEmergencyEmail = (email: string): boolean => {
  if (!email) return false;
  return email.endsWith('@admin.ru') || email.endsWith('@admin.com') || email.endsWith('@runandclaim.com') || email === EMERGENCY_CREDENTIALS.email;
};

