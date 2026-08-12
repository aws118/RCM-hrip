import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('claim_findings', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.string('finding_type', 50).notNullable();
    table.string('severity', 50).notNullable();
    table.string('title', 255).notNullable();
    table.text('description');
    table.text('explanation');
    table.text('evidence');
    table.text('recommended_action');
    table.jsonb('related_entity');
    table.uuid('rule_id');
    table.integer('rule_version');
    table.decimal('confidence_score', 3, 2);
    table.string('source', 50).notNullable();
    table.timestamps(true, true);

    table.index(['claim_id']);
    table.index('finding_type');
    table.index('severity');
    table.index('rule_id');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('claim_findings');
}
