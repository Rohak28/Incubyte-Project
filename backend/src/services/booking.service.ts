import type { DatabaseSync } from 'node:sqlite';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { UserRepository } from '../repositories/user.repository';
import { BookingRecord, BookingWithEvent } from '../types';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

/**
 * Business logic for ticket booking, user booking history, and cancellations.
 */
export class BookingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository,
    private readonly userRepo?: UserRepository
  ) {}

  private runInTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  bookTickets(
    userId: number,
    eventId: number,
    tickets: number,
    attendee?: { attendeeName?: string; attendeePhone?: string }
  ): BookingRecord {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Number of tickets must be a whole number of at least 1');
    }

    const user = this.userRepo?.findById(userId);
    const attendeeName = attendee?.attendeeName?.trim() || user?.name || '';
    const attendeePhone = attendee?.attendeePhone?.trim() || user?.phone || '';

    return this.runInTransaction(() => {
      const event = this.eventRepo.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError(
          `Only ${event.seatsAvailable} seat(s) available for this event`
        );
      }

      const updatedEvent = this.eventRepo.adjustSeats(eventId, -tickets);
      if (!updatedEvent) {
        throw new BadRequestError('Not enough seats available');
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
      return this.bookingRepo.create({
        userId,
        eventId,
        tickets,
        totalPrice,
        attendeeName,
        attendeePhone,
      });
    });
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepo.findByUserId(userId);
  }

  cancelBooking(userId: number, bookingId: number): BookingRecord {
    return this.runInTransaction(() => {
      const booking = this.bookingRepo.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new BadRequestError('Booking is already cancelled');
      }

      const event = this.eventRepo.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      const cancelled = this.bookingRepo.markCancelled(bookingId);
      if (!cancelled) {
        throw new BadRequestError('Booking is already cancelled');
      }

      this.eventRepo.adjustSeats(booking.eventId, booking.tickets);
      return cancelled;
    });
  }
}
