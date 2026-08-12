import knex from 'knex';
import type { Knex } from 'knex';
import config from '../knexfile.js';

const environment = process.env.NODE_ENV || 'development';

let db: Knex;

export function getDatabase(): Knex {
  if (!db) {
    db = knex(config[environment as keyof typeof config]);
  }
  return db;
}

export async function initializeDatabase(): Promise<void> {
  const database = getDatabase();
  try {
    // Test connection
    await database.raw('SELECT 1');
    console.log('Database connected successfully');
  } catch (error) {
    console.error('Failed to connect to database:', error);
    throw error;
  }
}

export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.destroy();
  }
}

export default getDatabase;
