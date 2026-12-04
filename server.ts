import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApiApp } from './src/server/app.js';
import { prisma } from './src/server/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = createApiApp();

  // Check PostgreSQL connectivity at startup
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('[DB] Connected to PostgreSQL via Prisma.');
  } catch (err) {
    console.error('[DB] PostgreSQL is not reachable yet. Check DATABASE_URL in .env (Neon/Docker).');
    if (IS_PROD) {
      console.error(err);
      process.exit(1);
    }
  }

  // ==================== VITE / STATIC SERVING ====================

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`APPC 2026 Platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
