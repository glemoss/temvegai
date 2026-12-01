import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('restaurant_changes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    // A change is about a restaurant, so it is removed together with it.
    table
      .uuid('restaurant_id')
      .notNullable()
      .references('id')
      .inTable('restaurants')
      .onDelete('CASCADE');
    table.text('text').notNullable();
    table.text('status').notNullable().defaultTo('pending');
    table
      .timestamp('created_at', { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
    table
      .timestamp('updated_at', { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
    table.check(
      'char_length(text) <= 300',
      [],
      'restaurant_changes_text_length_check',
    );
    table.check(
      "status in ('pending', 'applied', 'rejected')",
      [],
      'restaurant_changes_status_check',
    );
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('restaurant_changes');
}
