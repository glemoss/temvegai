import type { Knex } from 'knex';
import type {
  RestaurantChange,
  RestaurantChangeDecision,
  RestaurantChangeStatus,
} from '../../entities/restaurant-change.js';
import type { RestaurantChangeRepository } from '../restaurant-change.repository.js';

export interface RestaurantChangeRow {
  id: string;
  restaurant_id: string;
  text: string;
  status: RestaurantChangeStatus;
  created_at: Date;
  updated_at: Date;
}

export function toRestaurantChange(row: RestaurantChangeRow): RestaurantChange {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    text: row.text,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class KnexRestaurantChangeRepository implements RestaurantChangeRepository {
  constructor(private readonly db: Knex) {}

  async create(restaurantId: string, text: string): Promise<RestaurantChange> {
    const [row] = await this.db<RestaurantChangeRow>('restaurant_changes')
      .insert({ restaurant_id: restaurantId, text })
      .returning('*');
    return toRestaurantChange(row as RestaurantChangeRow);
  }

  async findAll(): Promise<RestaurantChange[]> {
    const rows = await this.db<RestaurantChangeRow>(
      'restaurant_changes',
    ).orderBy('created_at', 'desc');
    return rows.map(toRestaurantChange);
  }

  async findById(id: string): Promise<RestaurantChange | null> {
    const row = await this.db<RestaurantChangeRow>('restaurant_changes')
      .where({ id })
      .first();
    return row ? toRestaurantChange(row) : null;
  }

  // The pending status in the where clause makes the update the lock: a
  // change already decided is not updated again.
  async decide(
    id: string,
    decision: RestaurantChangeDecision,
  ): Promise<RestaurantChange | null> {
    const [row] = await this.db<RestaurantChangeRow>('restaurant_changes')
      .where({ id, status: 'pending' })
      .update({ status: decision, updated_at: this.db.fn.now() })
      .returning('*');
    return row ? toRestaurantChange(row as RestaurantChangeRow) : null;
  }
}
