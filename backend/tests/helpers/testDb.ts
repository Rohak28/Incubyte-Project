import fs from 'fs';
import os from 'os';
import path from 'path';
import type { DatabaseSync } from 'node:sqlite';
import { createDatabase } from '../../src/db/database';

export interface TestDbHandle {
  db: DatabaseSync;
  cleanup: () => void;
}

/**
 * Creates an isolated, file-backed SQLite database in a temporary directory
 * for integration and unit tests.
 */
export function createTestDatabase(): TestDbHandle {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'etbs-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const db = createDatabase(dbPath);

  return {
    db,
    cleanup: () => {
      try {
        db.close();
      } catch {
        // Ignore if already closed
      }
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
  };
}
