import { createApp } from './app';
import { env } from './config/env';
import { createDatabase } from './db/database';
import { seedDatabase } from './db/seed';

async function bootstrap() {
  const db = createDatabase(env.dbPath);
  await seedDatabase(db);

  const app = createApp(db);
  app.listen(env.port, () => {
    console.log(`Event Ticket Booking API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
