import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('rules', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').references('id').inTable('tenants').onDelete('CASCADE'); // NULL = global
    table.string('payer_id', 50);
    table.string('department_id', 50);
    table.string('name', 255).notNullable();
    table.text('description');
    table.string('category', 50).notNullable();
    table.string('severity', 50).notNullable();
    table.jsonb('condition').notNullable();
    table.jsonb('action').notNullable();
    table.integer('priority').notNullable().defaultTo(100);
    table.boolean('enabled').notNullable().defaultTo(true);
    table.timestamp('effective_date').notNullable();
    table.timestamp('expiry_date');
    table.integer('version').notNullable().defaultTo(1);
    table.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);

    table.index(['tenant_id']);
    table.index('payer_id');
    table.index('department_id');
    table.index('category');
    table.index('enabled');
    table.index('priority');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('rules');
}
