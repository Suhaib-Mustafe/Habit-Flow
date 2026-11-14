import { createApp } from './app.js';
import { initializeDemoUser, pool } from './db/pool.js';

const port = Number(process.env.PORT) || 3001;

try {
  const user = await initializeDemoUser();
  const app = createApp(user.id);
  const server = app.listen(port, () => {
    console.log(`HabitFlow API listening on port ${port}`);
  });
  const shutdown = () => {
    server.close(() => pool.end());
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
