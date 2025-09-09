-- Добавляем поле color для пользователей
ALTER TABLE users ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT '#00BCD4';

-- Обновляем существующих пользователей с детерминированным цветом
UPDATE users 
SET color = CASE 
  WHEN id = 'current-user-id' THEN '#00BCD4'
  ELSE '#00BCD4' -- пока все одинаковые, потом можно сделать детерминированными
END
WHERE color IS NULL;

-- Проверяем результат
SELECT id, nickname, color FROM users LIMIT 5;
