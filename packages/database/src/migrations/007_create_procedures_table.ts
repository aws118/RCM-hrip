import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('procedures', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.string('code', 50).notNullable();
    table.string('code_system', 50);
    table.text('description');
    table.date('service_date');
    table.string('provider_npi', 20);
    table.decimal('units', 10, 2);
    table.jsonb('modifiers');
    table.string('laterality', 50);
    table.jsonb('related_diagnoses');
    table.boolean('intraoperative_monitoring');
    table.timestamps(true, true);

    table.index(['claim_id']);
    table.index('code');
    table.index('service_date');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('procedures');
}
