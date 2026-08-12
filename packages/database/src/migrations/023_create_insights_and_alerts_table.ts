import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Insights table
  await knex.schema.createTable('insights', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');

    // Insight info
    table.enum('insight_type', [
      'TREND',
      'ANOMALY',
      'PATTERN',
      'RECOMMENDATION',
      'RISK',
      'OPPORTUNITY',
    ]).notNullable();
    table.string('title', 255).notNullable();
    table.text('description').notNullable();
    table.text('explanation').nullable();

    // Data
    table.string('metric_name', 100).notNullable();
    table.decimal('current_value', 20, 2).nullable();
    table.decimal('previous_value', 20, 2).nullable();
    table.decimal('change_pct', 8, 2).nullable();
    table.json('supporting_data').nullable();

    // Impact
    table.enum('severity', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).notNullable();
    table.decimal('potential_impact', 20, 2).nullable(); // In dollars
    table.integer('affected_items').nullable();

    // Status
    table.enum('status', ['NEW', 'ACKNOWLEDGED', 'RESOLVED', 'IGNORED']).defaultTo('NEW');
    table.uuid('acknowledged_by').nullable().references('id').inTable('users');
    table.timestamp('acknowledged_at').nullable();

    // Timeline
    table.timestamp('detected_at').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['insight_type']);
    table.index(['status']);
    table.index(['severity']);
    table.index(['detected_at']);
  });

  // Alerts table
  await knex.schema.createTable('alerts', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');

    // Alert info
    table.enum('alert_type', [
      'SLA_BREACH',
      'HIGH_DENIAL_RATE',
      'REVENUE_LEAKAGE',
      'PERFORMANCE_DEGRADATION',
      'QUEUE_BACKLOG',
      'COMPLIANCE_RISK',
      'CUSTOM',
    ]).notNullable();
    table.string('title', 255).notNullable();
    table.text('message').notNullable();

    // Severity
    table.enum('severity', ['INFO', 'WARNING', 'CRITICAL']).notNullable();
    table.decimal('threshold_value', 20, 2).nullable();
    table.decimal('current_value', 20, 2).nullable();

    // Status
    table.enum('status', ['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED']).defaultTo('ACTIVE');
    table.uuid('acknowledged_by').nullable().references('id').inTable('users');
    table.timestamp('acknowledged_at').nullable();
    table.text('resolution_notes').nullable();
    table.timestamp('resolved_at').nullable();

    // Configuration
    table.json('recipients').nullable(); // User IDs or emails
    table.boolean('email_sent').defaultTo(false);
    table.timestamp('email_sent_at').nullable();

    // Timeline
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['alert_type']);
    table.index(['status']);
    table.index(['severity']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('alerts');
  await knex.schema.dropTableIfExists('insights');
}
