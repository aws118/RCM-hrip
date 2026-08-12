import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('claim_notes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.uuid('author_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.text('text').notNullable();
    table.string('note_type', 50).notNullable();
    table.timestamps(true, true);

    table.index(['claim_id']);
    table.index(['author_id']);
    table.index('note_type');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('claim_notes');
}
