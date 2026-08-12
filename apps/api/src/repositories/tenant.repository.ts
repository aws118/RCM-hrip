import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface TenantRecord {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  created_at: Date;
  updated_at: Date;
}

export class TenantRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(name: string): Promise<TenantRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('tenants')
      .insert({
        id,
        name,
        status: 'active',
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return result[0];
  }

  async findById(id: string): Promise<TenantRecord | null> {
    return this.db('tenants').where('id', id).first();
  }

  async findByName(name: string): Promise<TenantRecord | null> {
    return this.db('tenants').where('name', name).first();
  }

  async list(options?: { limit?: number; offset?: number }): Promise<{
    tenants: TenantRecord[];
    total: number;
  }> {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const total = await this.db('tenants').count('* as count').first();
    const tenants = await this.db('tenants')
      .limit(limit)
      .offset(offset)
      .orderBy('created_at', 'desc');

    return {
      tenants,
      total: (total as any).count || 0,
    };
  }

  async update(id: string, updates: Partial<TenantRecord>): Promise<TenantRecord | null> {
    const result = await this.db('tenants')
      .where('id', id)
      .update(
        {
          ...updates,
          updated_at: new Date(),
        },
        '*'
      );

    if (result.length === 0) {
      return null;
    }

    return result[0];
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db('tenants').where('id', id).del();
    return result > 0;
  }

  async exists(name: string): Promise<boolean> {
    const result = await this.db('tenants')
      .where('name', name)
      .count('* as count')
      .first();

    return (result as any).count > 0;
  }
}

export function getTenantRepository(): TenantRepository {
  return new TenantRepository();
}
