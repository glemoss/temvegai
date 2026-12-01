import type { RestaurantChange } from '../entities/restaurant-change.js';
import type { RestaurantChangeRepository } from '../repositories/restaurant-change.repository.js';
import { decideRestaurantChange } from './decide-restaurant-change.js';

// The admin has edited the restaurant by hand; this only records it.
export class ApplyRestaurantChangeUseCase {
  constructor(
    private readonly restaurantChangeRepository: RestaurantChangeRepository,
  ) {}

  async execute(id: string): Promise<RestaurantChange> {
    return decideRestaurantChange(
      this.restaurantChangeRepository,
      id,
      'applied',
    );
  }
}
