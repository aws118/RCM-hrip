import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('patients', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.string('mrn', 50).notNullable();
    table.string('first_name', 100).notNullable();
    table.string('last_name', 100).notNullable();
    table.date('date_of_birth').notNullable();
    table.string('gender', 10);
    table.string('nationality', 100);
    table.string('language', 100);
    table.jsonb('external_ids');
    table.timestamps(true, true);

    table.unique(['tenant_id', 'mrn']);
    table.index(['tenant_id']);
    table.index('mrn');
    table.index(['first_name', 'last_name']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('patients');
}
