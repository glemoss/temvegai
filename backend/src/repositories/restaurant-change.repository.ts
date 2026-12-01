import type {
  RestaurantChange,
  RestaurantChangeDecision,
} from '../entities/restaurant-change.js';

export interface RestaurantChangeRepository {
  create(restaurantId: string, text: string): Promise<RestaurantChange>;
  // Newest first.
  findAll(): Promise<RestaurantChange[]>;
  findById(id: string): Promise<RestaurantChange | null>;
  // Moves a pending change to the decision. Returns null when there is no
  // pending change with the given id.
  decide(
    id: string,
    decision: RestaurantChangeDecision,
  ): Promise<RestaurantChange | null>;
}
