import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('claim_queue', (table) => {
    table.uuid('id').primary();
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');

    // Queue status and priority
    table.enum('queue_status', [
      'PENDING',
      'ASSIGNED',
      'IN_PROGRESS',
      'HOLD',
      'COMPLETED',
      'ESCALATED',
    ]).notNullable().defaultTo('PENDING');
    table.integer('priority').defaultTo(0); // Higher = more urgent
    table.enum('priority_level', ['LOW', 'NORMAL', 'HIGH', 'URGENT']).defaultTo('NORMAL');

    // Assignment
    table.uuid('assigned_to').nullable().references('id').inTable('users');
    table.timestamp('assigned_at').nullable();
    table.uuid('assigned_by').nullable().references('id').inTable('users');

    // Workflow tracking
    table.enum('workflow_status', [
      'NEW',
      'UNDER_REVIEW',
      'NEEDS_CORRECTION',
      'READY_FOR_APPROVAL',
      'APPROVED',
      'REJECTED',
      'SUBMITTED',
    ]).defaultTo('NEW');
    table.timestamp('first_assigned_at').nullable();
    table.timestamp('last_activity_at').nullable();

    // SLA and timing
    table.integer('sla_hours').nullable();
    table.timestamp('sla_due_at').nullable();
    table.boolean('sla_breached').defaultTo(false);
    table.integer('reassignments').defaultTo(0);
    table.integer('hold_count').defaultTo(0);

    // Context
    table.text('notes').nullable();
    table.json('metadata').nullable(); // Custom context data

    // Metrics
    table.integer('review_count').defaultTo(0);
    table.integer('correction_count').defaultTo(0);
    table.integer('total_time_seconds').defaultTo(0);

    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('completed_at').nullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['claim_id']);
    table.index(['assigned_to']);
    table.index(['queue_status']);
    table.index(['priority_level']);
    table.index(['sla_due_at']);
    table.index(['workflow_status']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('claim_queue');
}
