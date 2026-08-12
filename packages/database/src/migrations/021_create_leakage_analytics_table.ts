import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('leakage_analytics', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');

    // Time period
    table.date('analysis_date').notNullable();
    table.enum('period_type', ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL']).notNullable();

    // Aggregate metrics
    table.integer('total_encounters').notNullable();
    table.integer('total_leakages_detected').notNullable();
    table.integer('leakages_under_review').defaultTo(0);
    table.integer('leakages_recovered').defaultTo(0);

    // Financial impact
    table.bigint('total_estimated_leakage').notNullable(); // In cents
    table.bigint('total_recovered_amount').defaultTo(0); // In cents
    table.bigint('total_pending_recovery').defaultTo(0); // In cents

    // By type breakdown
    table.json('leakage_by_type').notNullable(); // {UNBILLED_PROCEDURE: {count, amount}}
    table.json('recovery_by_type').nullable(); // Recovery amounts by type

    // By severity
    table.json('leakage_by_severity').notNullable(); // {CRITICAL: {count, amount}}

    // By department/payer (if available)
    table.json('top_leak_sources').nullable(); // Top 5 departments/payers
    table.json('top_procedures_not_billed').nullable(); // Most common unbilled procedures

    // Recovery rate
    table.decimal('recovery_rate_pct', 5, 2).defaultTo(0); // Percentage of detected recovered
    table.decimal('avg_days_to_recovery', 8, 1).nullable();

    // Audit
    table.uuid('analyzed_by').nullable().references('id').inTable('users');
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['analysis_date']);
    table.index(['period_type']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('leakage_analytics');
}
