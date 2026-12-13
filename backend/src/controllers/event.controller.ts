import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { EventService } from '../services/event.service';
import { BadRequestError } from '../utils/errors';

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.string().trim().min(1, 'Category is required'),
  dateTime: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Valid ISO date/time is required',
  }),
  ticketPrice: z.number().nonnegative('Ticket price cannot be negative'),
  seatsAvailable: z.number().int().nonnegative('Seats available must be a non-negative integer'),
  performers: z.string().trim().max(300).optional(),
  description: z.string().trim().max(2000).optional(),
});

const updateEventSchema = createEventSchema.partial();

const addSeatsSchema = z.object({
  seats: z.number().int().min(1, 'Seats must be a whole number of at least 1'),
});

function parseId(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid event ID');
  }
  return id;
}

/**
 * HTTP handlers for event CRUD, search, and seat management.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = createEventSchema.parse(req.body);
      const event = this.eventService.createEvent(parsed);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  getUpcoming = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.getUpcomingEvents();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;

      const parsedMin = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined;
      const parsedMax = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined;

      if (parsedMin !== undefined && Number.isNaN(parsedMin)) {
        throw new BadRequestError('minPrice must be a valid number');
      }
      if (parsedMax !== undefined && Number.isNaN(parsedMax)) {
        throw new BadRequestError('maxPrice must be a valid number');
      }

      const events = this.eventService.searchEvents({
        name: typeof name === 'string' && name.trim() ? name : undefined,
        venue: typeof venue === 'string' && venue.trim() ? venue : undefined,
        category: typeof category === 'string' && category.trim() ? category : undefined,
        startDate: typeof startDate === 'string' && startDate.trim() ? startDate : undefined,
        endDate: typeof endDate === 'string' && endDate.trim() ? endDate : undefined,
        minPrice: parsedMin,
        maxPrice: parsedMax,
      });

      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parseId(req.params.id);
      const parsed = updateEventSchema.parse(req.body);
      const event = this.eventService.updateEvent(id, parsed);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parseId(req.params.id);
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parseId(req.params.id);
      const parsed = addSeatsSchema.parse(req.body);
      const event = this.eventService.addSeats(id, parsed.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };
}
