import express from 'express';
import cors from 'cors';
import habitsRoutes from './routes/habits.js';
import categoriesRoutes from './routes/categories.js';
import todayRoutes from './routes/today.js';
import calendarRoutes from './routes/calendar.js';
import statsRoutes from './routes/stats.js';
import settingsRoutes from './routes/settings.js';
import resetRoutes from './routes/reset.js';
import remindersRoutes from './routes/reminders.js';
import aiRoutes from './routes/ai.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { demoAuth } from './middleware/auth.js';

const configuredClientOrigin = process.env.CLIENT_ORIGIN?.trim().replace(/\/+$/, '');
const corsOptions = {
  origin: [
    'https://habit-flow-roan-one.vercel.app',
    'http://localhost:5173',
    configuredClientOrigin,
  ].filter(Boolean),
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
};

export function createApp(userId) {
  const app = express();
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '1mb' }));
  app.use(demoAuth(userId));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/habits', habitsRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/today', todayRoutes);
  app.use('/api/calendar', calendarRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/reminders', remindersRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api', resetRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
