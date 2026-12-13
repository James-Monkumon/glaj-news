import 'dotenv/config';

import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { createRequire } from 'node:module';
import { rateLimit } from 'express-rate-limit';
import { registerApiRoutes } from './routes/api.routes.js';

const require = createRequire(import.meta.url);
const helmet = require('helmet') as () => import('express').RequestHandler;

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: (process.env.FRONTEND_URL || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  })
);

registerApiRoutes(app);

// Keep a single consistent error response for unexpected route failures.
app.use(
  (error: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', error);
    if (res.headersSent) return;
    return res.status(500).json({ message: 'Internal server error' });
  }
);

export default app;
