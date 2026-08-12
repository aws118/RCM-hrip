import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('diagnoses', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.string('code', 50).notNullable();
    table.string('code_system', 50);
    table.text('description');
    table.string('diagnosis_type', 50);
    table.integer('sequence_number');
    table.string('present_on_admission', 10);
    table.date('onset_date');
    table.date('resolved_date');
    table.timestamps(true, true);

    table.index(['claim_id']);
    table.index('code');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('diagnoses');
}
