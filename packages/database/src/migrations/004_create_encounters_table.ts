import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('encounters', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.uuid('patient_id').notNullable().references('id').inTable('patients').onDelete('CASCADE');
    table.string('encounter_number', 50).notNullable();
    table.string('encounter_type', 50);
    table.timestamp('admission_date').notNullable();
    table.timestamp('discharge_date');
    table.string('location', 100);
    table.string('attending_provider_npi', 20);
    table.string('status', 50).notNullable().defaultTo('active');
    table.jsonb('external_ids');
    table.timestamps(true, true);

    table.index(['tenant_id']);
    table.index(['patient_id']);
    table.index('encounter_number');
    table.index('status');
    table.index('admission_date');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('encounters');
}
