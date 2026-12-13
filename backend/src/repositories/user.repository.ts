import type { DatabaseSync } from 'node:sqlite';
import { User, UserRole } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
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
      createdAt: row.created_at,
    };
  }

  findByEmail(email: string): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?'
    );
    const row = stmt.get(email.toLowerCase()) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findById(id: number): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
  }): User {
    const stmt = this.db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(
      input.name.trim(),
      input.email.toLowerCase().trim(),
      input.passwordHash,
      input.role
    );
    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created user');
    }
    return created;
  }
}
