import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('batch_operations', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.uuid('created_by').notNullable().references('id').inTable('users');

    // Operation info
    table.enum('operation_type', [
      'BULK_ASSIGN',
      'BULK_UPDATE_STATUS',
      'BULK_APPROVE',
      'BULK_REJECT',
      'BULK_SUBMIT',
      'BULK_HOLD',
      'BULK_RELEASE',
    ]).notNullable();
    table.text('description').nullable();

    // Status tracking
    table.enum('status', ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'CANCELLED']).defaultTo('PENDING');
    table.integer('total_count').notNullable();
    table.integer('processed_count').defaultTo(0);
    table.integer('success_count').defaultTo(0);
    table.integer('failure_count').defaultTo(0);

    // Operation details
    table.json('filter_criteria').notNullable(); // What claims were selected
    table.json('update_payload').notNullable(); // What changes to apply
    table.json('results').nullable(); // Detailed results

    // Error tracking
    table.text('error_message').nullable();
    table.json('failed_claims').nullable(); // Claims that failed

    // Timing
    table.timestamp('started_at').nullable();
    table.timestamp('completed_at').nullable();
    table.integer('duration_seconds').nullable();

    // Audit
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['created_by']);
    table.index(['operation_type']);
    table.index(['status']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('batch_operations');
}
