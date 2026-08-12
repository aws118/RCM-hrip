import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('denial_predictions', (table) => {
    table.uuid('id').primary();
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.uuid('tenant_id').notNullable().references('id').inTable('tenants').onDelete('CASCADE');

    // Prediction results
    table.decimal('denial_probability', 5, 4).notNullable(); // 0.0000 to 1.0000
    table.enum('risk_level', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).notNullable();
    table.text('risk_explanation').notNullable();

    // Risk factors
    table.json('top_risk_factors').notNullable(); // Array of risk factors with scores
    table.json('contributing_findings').nullable(); // Array of validation findings contributing to risk

    // Model information
    table.string('model_version', 50).notNullable();
    table.integer('model_confidence').nullable(); // 0-100 confidence in prediction
    table.timestamp('model_trained_at').nullable();

    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();

    // Indexes
    table.index(['tenant_id']);
    table.index(['claim_id']);
    table.index(['risk_level']);
    table.index(['denial_probability']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('denial_predictions');
}
