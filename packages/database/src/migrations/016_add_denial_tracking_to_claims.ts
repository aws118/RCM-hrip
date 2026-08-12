import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.table('claims', (table) => {
    // Denial prediction
    table.decimal('estimated_denial_probability', 5, 4).nullable();
    table.enum('estimated_denial_risk', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).nullable();

    // Actual denial tracking
    table.enum('denial_status', ['NOT_SUBMITTED', 'SUBMITTED', 'PAID', 'DENIED', 'APPEALED', 'RESOLVED']).defaultTo('NOT_SUBMITTED');
    table.uuid('denial_outcome_id').nullable().references('id').inTable('denial_outcomes');

    // Analytics
    table.json('denial_risk_factors').nullable(); // Store top risk factors
    table.timestamp('last_denial_prediction_at').nullable();

    // Indexes
    table.index(['denial_status']);
    table.index(['estimated_denial_risk']);
    table.index(['estimated_denial_probability']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.table('claims', (table) => {
    table.dropColumn('estimated_denial_probability');
    table.dropColumn('estimated_denial_risk');
    table.dropColumn('denial_status');
    table.dropColumn('denial_outcome_id');
    table.dropColumn('denial_risk_factors');
    table.dropColumn('last_denial_prediction_at');
  });
}
