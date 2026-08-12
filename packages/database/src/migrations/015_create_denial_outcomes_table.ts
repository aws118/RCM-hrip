import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('denial_outcomes', (table) => {
    table.uuid('id').primary();
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');

    // Outcome information
    table.enum('outcome_status', ['PAID', 'DENIED', 'PARTIAL_DENIAL', 'APPEALED', 'WITHDRAWN']).notNullable();
    table.string('denial_code', 50).nullable(); // Code provided by payer
    table.text('denial_reason').nullable(); // Human-readable reason
    table.json('denial_details').nullable(); // Additional details from payer

    // Appeal information
    table.boolean('appealed').defaultTo(false);
    table.enum('appeal_status', ['PENDING', 'IN_PROGRESS', 'APPROVED', 'DENIED', 'RESOLVED']).nullable();
    table.text('appeal_reason').nullable();
    table.integer('appeal_count').defaultTo(0);

    // Financial impact
    table.bigint('billed_amount').nullable(); // Amount billed in cents
    table.bigint('paid_amount').nullable(); // Amount paid in cents
    table.bigint('denied_amount').nullable(); // Amount denied in cents

    // Timeline
    table.timestamp('submission_date').nullable();
    table.timestamp('response_date').nullable();
    table.timestamp('appeal_date').nullable();
    table.timestamp('resolution_date').nullable();

    // Audit
    table.uuid('reported_by').nullable().references('id').inTable('users');
    table.timestamp('reported_at').nullable();

    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['claim_id']);
    table.index(['outcome_status']);
    table.index(['denial_code']);
    table.index(['response_date']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('denial_outcomes');
}
