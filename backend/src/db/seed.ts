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

  let admin = userRepo.findByEmail('admin@stagepass.com');
  if (!admin) {
    const adminHash = await bcrypt.hash('Admin123!', 10);
    admin = userRepo.create({
      name: 'StagePass Admin',
      email: 'admin@stagepass.com',
      passwordHash: adminHash,
      role: 'admin',
      phone: '+1 555 010 0001',
      city: 'New York',
      interests: ['concert', 'conference'],
      whatsappOptIn: true,
      notifyUpcoming: true,
    });
  } else if (!admin.phone) {
    userRepo.updateProfile(admin.id, {
      phone: '+1 555 010 0001',
      city: 'New York',
      interests: ['concert', 'conference'],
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
      phone: '+1 555 019 2834',
      city: 'San Francisco',
      interests: ['concert', 'sports', 'conference'],
      whatsappOptIn: true,
      notifyUpcoming: true,
    });
  } else if (!alex.phone) {
    alex =
      userRepo.updateProfile(alex.id, {
        phone: '+1 555 019 2834',
        city: 'San Francisco',
        interests: ['concert', 'sports', 'conference'],
      }) ?? alex;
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
      performers: 'London Philharmonic Orchestra • Cond. Maestro Julian Thorne',
      description:
        'An evening of timeless classical masterpieces featuring Beethoven Symphony No. 9 and Vivaldi Four Seasons with full 80-piece orchestra.',
    },
    {
      eventCode: 'DONE-102',
      name: 'Cloud & DevOps World Expo (Completed)',
      venue: 'Metro Convention Center',
      category: 'conference',
      dateTime: offsetIso(-12, 0),
      ticketPrice: 160.0,
      seatsAvailable: 0,
      performers: 'Kelsey H. (Kubernetes), Sarah Drasner, Martin Fowler',
      description:
        'Two-day technical conference covering distributed systems, GitOps, Kubernetes at scale, and platform engineering workshops.',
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
      performers: 'Arijit Sen & The Midnight Echoes (Opening: Maya Lin)',
      description:
        'Intimate unplugged acoustic session with chart-topping indie artists, craft mocktails, and meet-and-greet pass options. Doors open 45 mins prior.',
    },
    {
      eventCode: 'LIVE-202',
      name: 'Premier Championship Derby',
      venue: 'National Stadium',
      category: 'sports',
      dateTime: offsetIso(0, 6),
      ticketPrice: 125.0,
      seatsAvailable: 9,
      performers: 'India vs Australia • International ODI Clash',
      description:
        'High-stakes floodlit international match between India and Australia. Includes pre-match fan zone, national anthem ceremony, and full stadium food court access.',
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
      performers: 'Dr. Elena Rostova (AI Labs), Kent C. Dodds, Priya Nair',
      description:
        'Deep-dive keynotes and hands-on labs on LLM agents, TypeScript architecture, and production reliability. Lunch and networking mixer included.',
    },
    {
      eventCode: 'THT-302',
      name: 'The Phantom Encore',
      venue: 'Grand Lyric Theatre',
      category: 'theatre',
      dateTime: offsetIso(14, 0),
      ticketPrice: 65.0,
      seatsAvailable: 75,
      performers: 'Royal West End Touring Cast • Dir. Clara Vance',
      description:
        'Award-winning musical drama with live pit orchestra, dramatic stagecraft, and a 20-minute intermission. Dress code: Smart casual.',
    },
    {
      eventCode: 'CON-888',
      name: 'Neon Horizons Indie Fest',
      venue: 'Skyline Amphitheatre',
      category: 'concert',
      dateTime: offsetIso(21, 0),
      ticketPrice: 55.0,
      seatsAvailable: 0, // Sold-out demo event
      performers: 'Glass Animals, Tame Impala, Prateek Kuhad',
      description:
        'Open-air sunset-to-midnight music festival across two stages featuring laser light shows, merch village, and artisan food trucks.',
    },
    {
      eventCode: 'SPT-404',
      name: 'International Tennis Open Finals',
      venue: 'Center Court Arena',
      category: 'sports',
      dateTime: offsetIso(28, 0),
      ticketPrice: 110.0,
      seatsAvailable: 120,
      performers: 'Carlos Alcaraz (ESP) vs Jannik Sinner (ITA) • Men’s Singles Final',
      description:
        'Championship Grand Finale under the retractable roof at Center Court. Gates open 2 hours before first serve with trophy presentation.',
    },
  ];

  for (const evt of curatedEvents) {
    const existingEvt = eventRepo.findByEventCode(evt.eventCode);
    if (!existingEvt) {
      eventRepo.create(evt);
    } else if (!existingEvt.performers || !existingEvt.description) {
      eventRepo.update(existingEvt.id, {
        performers: evt.performers,
        description: evt.description,
      });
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
        attendeeName: alex.name,
        attendeePhone: alex.phone,
      });
    }

    const theatreEvent = eventRepo.findByEventCode('THT-302');
    if (theatreEvent) {
      const cancelled = bookingRepo.create({
        userId: alex.id,
        eventId: theatreEvent.id,
        tickets: 1,
        totalPrice: theatreEvent.ticketPrice,
        attendeeName: alex.name,
        attendeePhone: alex.phone,
      });
      bookingRepo.markCancelled(cancelled.id);
    }
  }
}
