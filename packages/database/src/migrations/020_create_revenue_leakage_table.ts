import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('revenue_leakage', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');
    table.uuid('encounter_id').nullable().references('id').inTable('encounters').onDelete('SET NULL');
    table.uuid('patient_id').nullable().references('id').inTable('patients').onDelete('SET NULL');

    // Leakage type
    table.enum('leakage_type', [
      'UNBILLED_PROCEDURE',
      'UNBILLED_SERVICE',
      'MISSING_CHARGE',
      'CHARGE_NOT_CLAIMED',
      'CLAIM_NOT_SUBMITTED',
      'CLAIM_NOT_PAID',
      'UNDERPAID_CLAIM',
      'DUPLICATE_BILLING',
    ]).notNullable();

    // Impact
    table.bigint('estimated_amount').notNullable(); // In cents
    table.enum('severity', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).notNullable();
    table.decimal('confidence_score', 5, 4).notNullable(); // 0-1

    // Details
    table.string('clinical_code', 50).nullable(); // ICD/CPT code
    table.string('clinical_description', 255).nullable();
    table.timestamp('service_date').nullable();
    table.text('explanation').notNullable();
    table.json('evidence').nullable(); // Supporting data

    // Related entities
    table.uuid('claim_id').nullable().references('id').inTable('claims').onDelete('SET NULL');
    table.uuid('charge_id').nullable().references('id').inTable('charges').onDelete('SET NULL');

    // Status and resolution
    table.enum('status', ['DETECTED', 'UNDER_REVIEW', 'APPROVED_FOR_RECOVERY', 'RECOVERED', 'EXCLUDED', 'CANNOT_BILL']).defaultTo('DETECTED');
    table.text('resolution_notes').nullable();
    table.uuid('resolved_by').nullable().references('id').inTable('users');
    table.timestamp('resolved_at').nullable();

    // Recovery
    table.bigint('recovered_amount').nullable(); // In cents
    table.timestamp('recovery_date').nullable();
    table.string('recovery_method', 100).nullable(); // NEW_CLAIM, AMENDMENT, etc.

    // Metrics
    table.integer('days_since_service').nullable();
    table.boolean('statute_expired').defaultTo(false); // Cannot bill if past statute

    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['encounter_id']);
    table.index(['patient_id']);
    table.index(['leakage_type']);
    table.index(['status']);
    table.index(['severity']);
    table.index(['service_date']);
    table.index(['estimated_amount']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('revenue_leakage');
}
