import bcrypt from 'bcryptjs';
import type { DatabaseSync } from 'node:sqlite';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { UserRepository } from '../repositories/user.repository';

function offsetIso(daysFromNow: number, hoursFromNow = 0): string {
  const date = new Date(
    Date.now() + daysFromNow * 24 * 60 * 60 * 1000 + hoursFromNow * 60 * 60 * 1000
  );
  return date.toISOString();
}

/**
 * Idempotently seeds demo accounts, curated events (past/done, live today,
 * sold-out, and upcoming), and sample bookings without overwriting user-created data.
 */
export async function seedDatabase(db: DatabaseSync): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);

  if (!userRepo.findByEmail('admin@stagepass.com')) {
    const adminHash = await bcrypt.hash('Admin123!', 10);
    userRepo.create({
      name: 'StagePass Admin',
      email: 'admin@stagepass.com',
      passwordHash: adminHash,
      role: 'admin',
    });
  }

  let alex = userRepo.findByEmail('alex@stagepass.com');
  if (!alex) {
    const userHash = await bcrypt.hash('User123!', 10);
    alex = userRepo.create({
      name: 'Alex Rivera',
      email: 'alex@stagepass.com',
      passwordHash: userHash,
      role: 'user',
    });
  }

  const curatedEvents = [
    // Done / Past Events (demonstrates "No past events" booking guard)
    {
      eventCode: 'DONE-101',
      name: 'Autumn Symphony Gala (Completed)',
      venue: 'Royal Philharmonic Hall',
      category: 'concert',
      dateTime: offsetIso(-5, 0),
      ticketPrice: 85.0,
      seatsAvailable: 14,
    },
    {
      eventCode: 'DONE-102',
      name: 'Cloud & DevOps World Expo (Completed)',
      venue: 'Metro Convention Center',
      category: 'conference',
      dateTime: offsetIso(-12, 0),
      ticketPrice: 160.0,
      seatsAvailable: 0,
    },
    // Live Today / Starting Soon (demonstrates urgency & low-seat indicators)
    {
      eventCode: 'LIVE-201',
      name: 'Indie Acoustic Night — Live Stage',
      venue: 'Blue Note Lounge',
      category: 'concert',
      dateTime: offsetIso(0, 3),
      ticketPrice: 45.0,
      seatsAvailable: 18,
    },
    {
      eventCode: 'LIVE-202',
      name: 'Premier Championship Derby',
      venue: 'National Stadium',
      category: 'sports',
      dateTime: offsetIso(0, 6),
      ticketPrice: 125.0,
      seatsAvailable: 9,
    },
    // Upcoming Events
    {
      eventCode: 'TECH-301',
      name: 'Full-Stack & AI Engineering Summit',
      venue: 'Innovation Hub Auditorium',
      category: 'conference',
      dateTime: offsetIso(7, 0),
      ticketPrice: 149.0,
      seatsAvailable: 280,
    },
    {
      eventCode: 'THT-302',
      name: 'The Phantom Encore',
      venue: 'Grand Lyric Theatre',
      category: 'theatre',
      dateTime: offsetIso(14, 0),
      ticketPrice: 65.0,
      seatsAvailable: 75,
    },
    {
      eventCode: 'CON-888',
      name: 'Neon Horizons Indie Fest',
      venue: 'Skyline Amphitheatre',
      category: 'concert',
      dateTime: offsetIso(21, 0),
      ticketPrice: 55.0,
      seatsAvailable: 0, // Sold-out demo event
    },
    {
      eventCode: 'SPT-404',
      name: 'International Tennis Open Finals',
      venue: 'Center Court Arena',
      category: 'sports',
      dateTime: offsetIso(28, 0),
      ticketPrice: 110.0,
      seatsAvailable: 120,
    },
  ];

  for (const evt of curatedEvents) {
    if (!eventRepo.findByEventCode(evt.eventCode)) {
      eventRepo.create(evt);
    }
  }

  // Seed sample bookings for Alex if they have none yet
  const existingBookings = bookingRepo.findByUserId(alex.id);
  if (existingBookings.length === 0) {
    const techEvent = eventRepo.findByEventCode('TECH-301');
    if (techEvent && techEvent.seatsAvailable >= 2) {
      eventRepo.adjustSeats(techEvent.id, -2);
      bookingRepo.create({
        userId: alex.id,
        eventId: techEvent.id,
        tickets: 2,
        totalPrice: Number((techEvent.ticketPrice * 2).toFixed(2)),
      });
    }

    const theatreEvent = eventRepo.findByEventCode('THT-302');
    if (theatreEvent) {
      const cancelled = bookingRepo.create({
        userId: alex.id,
        eventId: theatreEvent.id,
        tickets: 1,
        totalPrice: theatreEvent.ticketPrice,
      });
      bookingRepo.markCancelled(cancelled.id);
    }
  }
}
