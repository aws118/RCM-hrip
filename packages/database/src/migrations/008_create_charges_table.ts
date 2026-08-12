import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('charges', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('claim_id').notNullable().references('id').inTable('claims').onDelete('CASCADE');
    table.uuid('procedure_id').references('id').inTable('procedures').onDelete('SET NULL');
    table.string('charge_code', 50);
    table.text('description');
    table.bigint('amount'); // Amount in cents
    table.decimal('units', 10, 2);
    table.bigint('rate'); // Rate in cents
    table.date('service_date');
    table.integer('sequence_number');
    table.timestamps(true, true);

    table.index(['claim_id']);
    table.index(['procedure_id']);
    table.index('service_date');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('charges');
}
