import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('claim_approvals', (table) => {
    table.uuid('id').primary();
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');

    // Approval state
    table.enum('approval_status', [
      'DRAFT',
      'SUBMITTED_FOR_APPROVAL',
      'APPROVED',
      'REJECTED',
      'WITHDRAWN',
      'RESUBMITTED',
    ]).notNullable().defaultTo('DRAFT');

    // Reviewer information
    table.uuid('requested_by').notNullable().references('id').inTable('users');
    table.timestamp('requested_at').notNullable();

    table.uuid('reviewed_by').nullable().references('id').inTable('users');
    table.timestamp('reviewed_at').nullable();

    // Approval details
    table.text('approval_reason').nullable();
    table.text('rejection_reason').nullable();
    table.json('approval_comments').nullable(); // Array of comments from review

    // Changes approved
    table.json('approved_changes').nullable(); // What corrections were approved
    table.boolean('requires_corrections').defaultTo(false);
    table.json('required_corrections').nullable(); // Array of needed corrections

    // Submission details
    table.timestamp('submitted_at').nullable();
    table.string('submission_status', 50).nullable(); // PENDING, SENT, ACKNOWLEDGED, etc.
    table.string('clearinghouse_reference', 100).nullable(); // Reference from clearinghouse
    table.json('submission_response').nullable(); // Full response from clearinghouse

    // Audit trail
    table.json('approval_history').nullable(); // Array of approval events
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['claim_id']);
    table.index(['approval_status']);
    table.index(['requested_by']);
    table.index(['reviewed_by']);
    table.index(['requested_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('claim_approvals');
}
