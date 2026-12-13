import { EventRepository, EventSearchFilters } from '../repositories/event.repository';
import { EventRecord } from '../types';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

/**
 * Business logic for event management and discovery.
 */
export class EventService {
  constructor(private readonly eventRepo: EventRepository) {}

  createEvent(input: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
    performers?: string;
    description?: string;
  }): EventRecord {
    const existing = this.eventRepo.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`Event code '${input.eventCode.trim()}' already exists`);
    }

    return this.eventRepo.create(input);
  }

  getUpcomingEvents(): EventRecord[] {
    return this.eventRepo.findUpcoming(new Date().toISOString());
  }

  searchEvents(filters: EventSearchFilters): EventRecord[] {
    return this.eventRepo.search(filters);
  }

  updateEvent(
    id: number,
    input: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
      performers: string;
      description: string;
    }>
  ): EventRecord {
    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode !== undefined) {
      const codeOwner = this.eventRepo.findByEventCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`Event code '${input.eventCode.trim()}' already exists`);
      }
    }

    const updated = this.eventRepo.update(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  addSeats(id: number, seats: number): EventRecord {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestError('Seats to add must be a whole number of at least 1');
    }

    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updated = this.eventRepo.adjustSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }
}
