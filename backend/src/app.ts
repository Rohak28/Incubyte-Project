import cors from 'cors';
import express, { Express } from 'express';
import fs from 'fs';
import path from 'path';
import type { DatabaseSync } from 'node:sqlite';
import { AuthController } from './controllers/auth.controller';
import { BookingController } from './controllers/booking.controller';
import { EventController } from './controllers/event.controller';
import { errorHandler } from './middleware/error.middleware';
import { BookingRepository } from './repositories/booking.repository';
import { EventRepository } from './repositories/event.repository';
import { UserRepository } from './repositories/user.repository';
import { createAuthRouter } from './routes/auth.routes';
import { createBookingRouter } from './routes/booking.routes';
import { createEventRouter } from './routes/event.routes';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { EventService } from './services/event.service';

/**
 * Composes the Express application with injected database dependencies.
 */
export function createApp(db: DatabaseSync): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);

  const authService = new AuthService(userRepo);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(db, bookingRepo, eventRepo, userRepo);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, bookingController));
  app.use('/api/bookings', createBookingRouter(bookingController));

  // Serve built React SPA in production when frontend/dist exists
  const candidateDistPaths = [
    process.env.FRONTEND_DIST_PATH,
    path.resolve(__dirname, '..', '..', 'frontend', 'dist'),
    path.resolve(process.cwd(), 'frontend', 'dist'),
    path.resolve(process.cwd(), '..', 'frontend', 'dist'),
  ].filter((p): p is string => Boolean(p));

  const frontendDist = candidateDistPaths.find((p) =>
    fs.existsSync(path.join(p, 'index.html'))
  );
  if (frontendDist) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use(errorHandler);

  return app;
}
