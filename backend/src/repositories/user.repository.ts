import type { DatabaseSync } from 'node:sqlite';
import { User, UserRole } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  phone: string;
  city: string;
  interests: string;
  whatsapp_opt_in: number;
  notify_upcoming: number;
  created_at: string;
}

function parseInterests(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Data access layer for user persistence in SQLite.
 */
export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  private mapRow(row: UserRow): User {
    return {
      id: Number(row.id),
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      phone: row.phone || '',
      city: row.city || '',
      interests: parseInterests(row.interests),
      whatsappOptIn: Boolean(row.whatsapp_opt_in),
      notifyUpcoming: Boolean(row.notify_upcoming),
      createdAt: row.created_at,
    };
  }

  findByEmail(email: string): User | null {
    const stmt = this.db.prepare(
      `SELECT id, name, email, password_hash, role, phone, city, interests,
              whatsapp_opt_in, notify_upcoming, created_at
       FROM users WHERE email = ?`
    );
    const row = stmt.get(email.toLowerCase()) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findById(id: number): User | null {
    const stmt = this.db.prepare(
      `SELECT id, name, email, password_hash, role, phone, city, interests,
              whatsapp_opt_in, notify_upcoming, created_at
       FROM users WHERE id = ?`
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    phone?: string;
    city?: string;
    interests?: string[];
    whatsappOptIn?: boolean;
    notifyUpcoming?: boolean;
  }): User {
    const stmt = this.db.prepare(
      `INSERT INTO users (name, email, password_hash, role, phone, city, interests, whatsapp_opt_in, notify_upcoming)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(
      input.name.trim(),
      input.email.toLowerCase().trim(),
      input.passwordHash,
      input.role,
      (input.phone ?? '').trim(),
      (input.city ?? '').trim(),
      JSON.stringify(input.interests ?? []),
      input.whatsappOptIn === false ? 0 : 1,
      input.notifyUpcoming === false ? 0 : 1
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created user');
    }
    return created;
  }

  updateProfile(
    id: number,
    input: Partial<{
      name: string;
      phone: string;
      city: string;
      interests: string[];
      whatsappOptIn: boolean;
      notifyUpcoming: boolean;
    }>
  ): User | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const stmt = this.db.prepare(
      `UPDATE users
       SET name = ?, phone = ?, city = ?, interests = ?, whatsapp_opt_in = ?, notify_upcoming = ?
       WHERE id = ?`
    );
    stmt.run(
      input.name !== undefined ? input.name.trim() : existing.name,
      input.phone !== undefined ? input.phone.trim() : existing.phone,
      input.city !== undefined ? input.city.trim() : existing.city,
      JSON.stringify(input.interests !== undefined ? input.interests : existing.interests),
      (input.whatsappOptIn !== undefined ? input.whatsappOptIn : existing.whatsappOptIn) ? 1 : 0,
      (input.notifyUpcoming !== undefined ? input.notifyUpcoming : existing.notifyUpcoming) ? 1 : 0,
      id
    );
    return this.findById(id);
  }
}
