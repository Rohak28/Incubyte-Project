import bcrypt from 'bcryptjs';
import type { DatabaseSync } from 'node:sqlite';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { UserRepository } from '../repositories/user.repository';

function futureIso(daysFromNow: number, hour = 19): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

/**
 * Populates the database with realistic demo users, upcoming events, and sample
 * bookings if no users exist yet. Safe to call repeatedly (idempotent).
 */
export async function seedDatabase(db: DatabaseSync): Promise<void> {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (Number(row.count) > 0) {
    return;
  }

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);

  const adminHash = await bcrypt.hash('Admin123!', 10);
  const userHash = await bcrypt.hash('User123!', 10);

  userRepo.create({
    name: 'StagePass Admin',
    email: 'admin@stagepass.com',
    passwordHash: adminHash,
    role: 'admin',
  });

  const alex = userRepo.create({
    name: 'Alex Rivera',
    email: 'alex@stagepass.com',
    passwordHash: userHash,
    role: 'user',
  });

  const events = [
    {
      eventCode: 'CON-2026',
      name: 'Midnight Symphony Live',
      venue: 'Royal Philharmonic Hall',
      category: 'concert',
      dateTime: futureIso(5, 20),
      ticketPrice: 79.0,
      seatsAvailable: 140,
    },
    {
      eventCode: 'TECH-101',
      name: 'Full-Stack & AI Summit',
      venue: 'Metro Convention Center',
      category: 'conference',
      dateTime: futureIso(12, 9),
      ticketPrice: 149.0,
      seatsAvailable: 320,
    },
    {
      eventCode: 'SPT-404',
      name: 'Premier League Championship Final',
      venue: 'National Arena',
      category: 'sports',
      dateTime: futureIso(18, 18),
      ticketPrice: 120.0,
      seatsAvailable: 45,
    },
    {
      eventCode: 'THT-302',
      name: 'The Phantom Encore',
      venue: 'Grand Lyric Theatre',
      category: 'theatre',
      dateTime: futureIso(22, 19),
      ticketPrice: 65.0,
      seatsAvailable: 80,
    },
    {
      eventCode: 'CON-888',
      name: 'Neon Horizons Indie Fest',
      venue: 'Skyline Amphitheatre',
      category: 'concert',
      dateTime: futureIso(30, 17),
      ticketPrice: 55.0,
      seatsAvailable: 0, // Sold out demo event
    },
    {
      eventCode: 'TECH-205',
      name: 'Cloud Native Architecture Workshop',
      venue: 'Innovation Hub Auditorium',
      category: 'conference',
      dateTime: futureIso(35, 10),
      ticketPrice: 95.0,
      seatsAvailable: 60,
    },
  ];

  const createdEvents = events.map((evt) => eventRepo.create(evt));

  // Seed one confirmed booking and one cancelled booking for Alex
  const firstEvent = createdEvents[0];
  eventRepo.adjustSeats(firstEvent.id, -2);
  bookingRepo.create({
    userId: alex.id,
    eventId: firstEvent.id,
    tickets: 2,
    totalPrice: Number((firstEvent.ticketPrice * 2).toFixed(2)),
  });

  const fourthEvent = createdEvents[3];
  const cancelledBooking = bookingRepo.create({
    userId: alex.id,
    eventId: fourthEvent.id,
    tickets: 1,
    totalPrice: fourthEvent.ticketPrice,
  });
  bookingRepo.markCancelled(cancelledBooking.id);
}
