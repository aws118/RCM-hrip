import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('dashboards', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.uuid('created_by').notNullable().references('id').inTable('users');

    // Dashboard info
    table.string('name', 255).notNullable();
    table.string('slug', 255).notNullable().unique();
    table.text('description').nullable();
    table.enum('dashboard_type', ['EXECUTIVE', 'OPERATIONS', 'ANALYST', 'CUSTOM']).notNullable();

    // Configuration
    table.json('metrics').notNullable(); // Array of metric IDs
    table.json('widgets').notNullable(); // Widget configuration
    table.json('filters').nullable(); // Default filters
    table.json('layout').nullable(); // Widget positions and sizes

    // Visibility
    table.boolean('is_public').defaultTo(false);
    table.json('shared_with_roles').nullable(); // Array of roles with access
    table.json('shared_with_users').nullable(); // Array of user IDs with access

    // Status
    table.boolean('is_active').defaultTo(true);
    table.integer('refresh_interval_seconds').defaultTo(300); // 5 minutes

    // Audit
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('last_viewed_at').nullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['created_by']);
    table.index(['dashboard_type']);
    table.index(['is_active']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('dashboards');
}
