import type { DatabaseSync } from 'node:sqlite';
import { BookingRecord, BookingStatus, BookingWithEvent } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  attendee_name: string;
  attendee_phone: string;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price: number;
  performers: string;
  description: string;
}

/**
 * Data access layer for booking persistence in SQLite.
 */
export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  private mapRow(row: BookingRow): BookingRecord {
    return {
      id: Number(row.id),
      userId: Number(row.user_id),
      eventId: Number(row.event_id),
      tickets: Number(row.tickets),
      totalPrice: Number(row.total_price),
      attendeeName: row.attendee_name || '',
      attendeePhone: row.attendee_phone || '',
      bookedAt: row.booked_at,
      status: row.status,
    };
  }

  private mapWithEventRow(row: BookingWithEventRow): BookingWithEvent {
    return {
      ...this.mapRow(row),
      eventCode: row.event_code,
      eventName: row.event_name,
      venue: row.venue,
      category: row.category,
      eventDateTime: row.event_date_time,
      ticketPrice: Number(row.ticket_price),
      performers: row.performers || '',
      description: row.description || '',
    };
  }

  findById(id: number): BookingRecord | null {
    const stmt = this.db.prepare('SELECT * FROM bookings WHERE id = ?');
    const row = stmt.get(id) as BookingRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByUserId(userId: number): BookingWithEvent[] {
    const stmt = this.db.prepare(`
      SELECT
        b.*,
        e.event_code,
        e.name AS event_name,
        e.venue,
        e.category,
        e.date_time AS event_date_time,
        e.ticket_price,
        e.performers,
        e.description
      FROM bookings b
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.user_id = ?
      ORDER BY b.booked_at DESC, b.id DESC
    `);
    const rows = stmt.all(userId) as unknown as BookingWithEventRow[];
    return rows.map((r) => this.mapWithEventRow(r));
  }

  create(input: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
    attendeeName?: string;
    attendeePhone?: string;
  }): BookingRecord {
    const bookedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO bookings (user_id, event_id, tickets, total_price, attendee_name, attendee_phone, booked_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed')
    `);
    const result = stmt.run(
      input.userId,
      input.eventId,
      input.tickets,
      input.totalPrice,
      (input.attendeeName ?? '').trim(),
      (input.attendeePhone ?? '').trim(),
      bookedAt
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created booking');
    }
    return created;
  }

  markCancelled(id: number): BookingRecord | null {
    const stmt = this.db.prepare(`
      UPDATE bookings
      SET status = 'cancelled'
      WHERE id = ? AND status = 'confirmed'
    `);
    const result = stmt.run(id);
    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }
}
