import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.string('email', 255).notNullable().unique();
    table.string('first_name', 100);
    table.string('last_name', 100);
    table.string('password_hash', 255);
    table.string('role', 50).notNullable().defaultTo('analyst');
    table.string('status', 50).notNullable().defaultTo('active');
    table.timestamp('last_login');
    table.timestamps(true, true);

    table.index(['tenant_id']);
    table.index(['status']);
    table.index('email');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('users');
}
