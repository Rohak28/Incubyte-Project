import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

export function createEventRouter(
  eventController: EventController,
  bookingController: BookingController
): Router {
  const router = Router();

  router.use(authenticate);

  // Public to authenticated users
  router.get('/', eventController.getUpcoming);
  router.get('/search', eventController.search);
  router.post('/:id/book', bookingController.book);

  // Admin-only routes
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);
  router.post('/:id/add-seats', requireAdmin, eventController.addSeats);

  return router;
}
