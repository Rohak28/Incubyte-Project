import { NextFunction, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { BookingService } from '../services/booking.service';
import { BadRequestError, UnauthorizedError } from '../utils/errors';

const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a whole number' })
    .int('Tickets must be a whole number')
    .min(1, 'At least 1 ticket must be booked'),
});

function parseId(raw: string | string[], label: string): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError(`Invalid ${label} ID`);
  }
  return id;
}

/**
 * HTTP handlers for booking tickets, listing user bookings, and cancelling bookings.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const eventId = parseId(req.params.id, 'event');
      const parsed = bookTicketsSchema.parse(req.body);
      const booking = this.bookingService.bookTickets(req.user.userId, eventId, parsed.tickets);
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  getMyBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = this.bookingService.getUserBookings(req.user.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookingId = parseId(req.params.id, 'booking');
      const booking = this.bookingService.cancelBooking(req.user.userId, bookingId);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}
