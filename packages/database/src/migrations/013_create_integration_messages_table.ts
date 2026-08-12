import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('integration_messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.string('source_system', 50).notNullable();
    table.string('destination_system', 50);
    table.string('message_type', 50).notNullable();
    table.string('external_id', 100);
    table.jsonb('payload');
    table.string('status', 50).notNullable().defaultTo('RECEIVED');
    table.integer('retry_count').notNullable().defaultTo(0);
    table.text('error_message');
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('processed_at');

    table.index(['tenant_id']);
    table.index('status');
    table.index(['source_system', 'destination_system']);
    table.index('external_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('integration_messages');
}
