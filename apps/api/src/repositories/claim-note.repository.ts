import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface ClaimNoteRecord {
  id: string;
  claim_id: string;
  author_id: string;
  text: string;
  note_type: 'internal' | 'correction' | 'review';
  created_at: Date;
  updated_at: Date;
}

export class ClaimNoteRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(
    claimId: string,
    authorId: string,
    text: string,
    noteType: 'internal' | 'correction' | 'review'
  ): Promise<ClaimNoteRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('claim_notes')
      .insert({
        id,
        claim_id: claimId,
        author_id: authorId,
        text,
        note_type: noteType,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return result[0];
  }

  async getByClaimId(claimId: string): Promise<ClaimNoteRecord[]> {
    return this.db('claim_notes')
      .where('claim_id', claimId)
      .orderBy('created_at', 'desc');
  }

  async getById(id: string, claimId: string): Promise<ClaimNoteRecord | null> {
    return this.db('claim_notes').where('id', id).where('claim_id', claimId).first();
  }

  async delete(id: string, claimId: string): Promise<boolean> {
    const result = await this.db('claim_notes')
      .where('id', id)
      .where('claim_id', claimId)
      .del();

    return result > 0;
  }
}

export function getClaimNoteRepository(): ClaimNoteRepository {
  return new ClaimNoteRepository();
}
