import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface UserRecord {
  id: string;
  tenant_id: string;
  email: string;
  first_name: string;
  last_name: string;
  password_hash: string;
  role: 'admin' | 'manager' | 'analyst';
  status: 'active' | 'inactive';
  last_login?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserInput {
  tenantId: string;
  email: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
  role: 'admin' | 'manager' | 'analyst';
}

export interface UpdateUserInput {
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: 'admin' | 'manager' | 'analyst';
  status?: 'active' | 'inactive';
}

export class UserRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('users')
      .insert({
        id,
        tenant_id: input.tenantId,
        email: input.email,
        first_name: input.firstName,
        last_name: input.lastName,
        password_hash: input.passwordHash,
        role: input.role,
        status: 'active',
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return result[0];
  }

  async findById(id: string, tenantId: string): Promise<UserRecord | null> {
    return this.db('users')
      .where('id', id)
      .where('tenant_id', tenantId)
      .first();
  }

  async findByEmail(email: string, tenantId: string): Promise<UserRecord | null> {
    return this.db('users')
      .where('email', email)
      .where('tenant_id', tenantId)
      .first();
  }

  async findByEmailGlobal(email: string): Promise<UserRecord | null> {
    return this.db('users').where('email', email).first();
  }

  async listByTenant(
    tenantId: string,
    options?: { limit?: number; offset?: number; status?: string }
  ): Promise<{ users: UserRecord[]; total: number }> {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    let query = this.db('users').where('tenant_id', tenantId);

    if (options?.status) {
      query = query.where('status', options.status);
    }

    const total = await query.clone().count('* as count').first();
    const users = await query.limit(limit).offset(offset).orderBy('created_at', 'desc');

    return {
      users,
      total: (total as any).count || 0,
    };
  }

  async update(id: string, tenantId: string, input: UpdateUserInput): Promise<UserRecord | null> {
    const now = new Date();

    const result = await this.db('users')
      .where('id', id)
      .where('tenant_id', tenantId)
      .update(
        {
          email: input.email,
          first_name: input.firstName,
          last_name: input.lastName,
          role: input.role,
          status: input.status,
          updated_at: now,
        },
        '*'
      );

    if (result.length === 0) {
      return null;
    }

    return result[0];
  }

  async delete(id: string, tenantId: string): Promise<boolean> {
    const result = await this.db('users')
      .where('id', id)
      .where('tenant_id', tenantId)
      .del();

    return result > 0;
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.db('users')
      .where('id', id)
      .update({
        last_login: new Date(),
        updated_at: new Date(),
      });
  }

  async exists(email: string, tenantId: string): Promise<boolean> {
    const result = await this.db('users')
      .where('email', email)
      .where('tenant_id', tenantId)
      .count('* as count')
      .first();

    return (result as any).count > 0;
  }
}

export function getUserRepository(): UserRepository {
  return new UserRepository();
}
