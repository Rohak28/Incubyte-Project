import type { DatabaseSync } from 'node:sqlite';
import { EventRecord } from '../types';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Data access layer for event persistence and queries in SQLite.
 */
export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  private mapRow(row: EventRow): EventRecord {
    return {
      id: Number(row.id),
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: Number(row.ticket_price),
      seatsAvailable: Number(row.seats_available),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  findById(id: number): EventRecord | null {
    const stmt = this.db.prepare('SELECT * FROM events WHERE id = ?');
    const row = stmt.get(id) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const stmt = this.db.prepare('SELECT * FROM events WHERE event_code = ?');
    const row = stmt.get(eventCode.trim()) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findUpcoming(nowIso: string): EventRecord[] {
    const stmt = this.db.prepare(
      'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC'
    );
    const rows = stmt.all(nowIso) as unknown as EventRow[];
    return rows.map((r) => this.mapRow(r));
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase().trim()}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase().trim()}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase().trim());
    }
    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const stmt = this.db.prepare(
      `SELECT * FROM events ${whereClause} ORDER BY date_time ASC`
    );
    const rows = stmt.all(...params) as unknown as EventRow[];
    return rows.map((r) => this.mapRow(r));
  }

  create(input: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }): EventRecord {
    const stmt = this.db.prepare(`
      INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      input.eventCode.trim(),
      input.name.trim(),
      input.venue.trim(),
      input.category.trim().toLowerCase(),
      input.dateTime,
      input.ticketPrice,
      input.seatsAvailable
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created event');
    }
    return created;
  }

  update(
    id: number,
    input: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }>
  ): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const stmt = this.db.prepare(`
      UPDATE events
      SET event_code = ?,
          name = ?,
          venue = ?,
          category = ?,
          date_time = ?,
          ticket_price = ?,
          seats_available = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `);

    stmt.run(
      input.eventCode !== undefined ? input.eventCode.trim() : existing.eventCode,
      input.name !== undefined ? input.name.trim() : existing.name,
      input.venue !== undefined ? input.venue.trim() : existing.venue,
      input.category !== undefined ? input.category.trim().toLowerCase() : existing.category,
      input.dateTime !== undefined ? input.dateTime : existing.dateTime,
      input.ticketPrice !== undefined ? input.ticketPrice : existing.ticketPrice,
      input.seatsAvailable !== undefined ? input.seatsAvailable : existing.seatsAvailable,
      id
    );

    return this.findById(id);
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM events WHERE id = ?');
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }

  adjustSeats(id: number, delta: number): EventRecord | null {
    const stmt = this.db.prepare(`
      UPDATE events
      SET seats_available = seats_available + ?,
          updated_at = datetime('now')
      WHERE id = ? AND seats_available + ? >= 0
    `);
    const result = stmt.run(delta, id, delta);
    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }
}
