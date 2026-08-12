import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('claims', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.string('claim_id', 100).notNullable();
    table.uuid('patient_id').notNullable().references('id').inTable('patients').onDelete('CASCADE');
    table.uuid('encounter_id').notNullable().references('id').inTable('encounters').onDelete('CASCADE');
    table.string('payer_id', 50);
    table.string('provider_npi', 20);
    table.string('bill_type', 50);
    table.string('frequency_code', 50);
    table.date('admission_date');
    table.date('discharge_date');
    table.string('validation_status', 50).notNullable().defaultTo('pending');
    table.string('workflow_status', 50).notNullable().defaultTo('DRAFT');
    table.uuid('assigned_to').references('id').inTable('users').onDelete('SET NULL');
    table.string('source_system', 50).notNullable();
    table.string('external_id', 100);
    table.uuid('created_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.uuid('updated_by').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.timestamps(true, true);

    table.unique(['tenant_id', 'claim_id']);
    table.index(['tenant_id']);
    table.index(['patient_id']);
    table.index(['encounter_id']);
    table.index('workflow_status');
    table.index('validation_status');
    table.index('payer_id');
    table.index('assigned_to');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('claims');
}
