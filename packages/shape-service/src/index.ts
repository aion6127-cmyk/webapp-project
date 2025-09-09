import express from 'express';
import { router } from './routes';
import { territoriesRouter } from './routes/territories';
import { debugRouter } from './routes/debug';
import getPort from 'get-port';

const app = express();
app.use(express.json({limit:'5mb'}));
app.use('/api', router);
app.use('/territories', territoriesRouter);
app.use('/debug', debugRouter);

async function startServer() {
  const preferred = Number(process.env.SHAPE_SERVICE_PORT ?? 3003);
  // Ищем свободный порт в диапазоне [preferred .. preferred+5]
  const port = await getPort({ port: [preferred, preferred + 1, preferred + 2, preferred + 3, preferred + 4, preferred + 5] });

  app.listen(port, '0.0.0.0', () => {
    console.log(`[shape-service] listening on http://0.0.0.0:${port}`);
    console.log(`[shape-service] Android emulator: http://10.0.2.2:${port}`);
    console.log(`[shape-service] preferred: ${preferred}${port !== preferred ? ' → picked free' : ''}`);
    
    // Сохраняем порт в env для других сервисов
    process.env.ACTUAL_SHAPE_SERVICE_PORT = port.toString();
  });
}

// Чистое завершение процессов
process.on('SIGTERM', () => {
  console.log('[shape-service] SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('[shape-service] SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();

