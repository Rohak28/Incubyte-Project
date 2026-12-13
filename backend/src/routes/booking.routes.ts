import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';

export function createBookingRouter(controller: BookingController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', controller.getMyBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
