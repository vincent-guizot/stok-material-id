import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import routes from './routes/index.js';
import { errorHandler } from './middlewares/errorHandler.js';
import {
  requestIdMiddleware,
  responseEnvelopeMiddleware,
  activityLoggerMiddleware,
} from './common/contract.js';
import { buildOpenApi } from './docs/openapi.js';
import { APP_META } from './constants/index.js';
import sequelize, { ensureDatabaseExists } from './config/database.js';
import { User } from './models/index.js';
import { runSeeder } from './seeders/initialSeed.js';
import { migrateUp } from './database/migrator.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const openApiDoc = buildOpenApi();

const corsOrigin = process.env.CORS_ORIGIN?.trim();
app.use(
  cors({
    origin: corsOrigin ? corsOrigin.split(',').map((o) => o.trim()) : true,
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestIdMiddleware);
app.use(responseEnvelopeMiddleware);
app.use(activityLoggerMiddleware);

// Root info
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: `${APP_META.NAME} is running.`,
    data: {
      app: APP_META.NAME,
      version: APP_META.VERSION,
      status: 'running',
      health: '/api/v1/health',
      docs: '/api/docs',
      openApiJson: '/api/docs.json',
    },
  });
});

// Swagger OpenAPI 3.0 Documentation
if (process.env.SWAGGER_ENABLED !== 'false') {
  app.get('/api/docs.json', (_req, res) => res.json(openApiDoc));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));
}

// Mount API v1 & alias /api
app.use('/api/v1', routes);
app.use('/api', routes);

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

// Centralized Error Handler
app.use(errorHandler);

// Jalankan server hanya jika bukan dalam mode test
if (process.env.NODE_ENV !== 'test') {
  async function startServer() {
    try {
      await ensureDatabaseExists();
      await sequelize.authenticate();
      console.log('[Database] Terhubung dengan sukses ke PostgreSQL.');

      await migrateUp();
      console.log('[Database] Migration selesai (skema terbaru).');

      // Pastikan ada akun user minimal (jika database baru/kosong)
      const userCount = await User.count();
      if (userCount === 0) {
        console.log('[Database] Belum ada data pengguna, menjalankan seeder awal...');
        await runSeeder();
      }

      app.listen(PORT, '0.0.0.0', () => {
        console.log(
          `[Server] StokMaterial.id Backend aktif di http://localhost:${PORT} (Swagger: http://localhost:${PORT}/api/docs)`,
        );
      });
    } catch (err) {
      console.error('[Server Error] Gagal menyalakan server:', err.message);
    }
  }

  startServer();
}

export default app;
