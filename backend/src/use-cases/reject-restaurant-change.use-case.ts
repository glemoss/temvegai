import type { RestaurantChange } from '../entities/restaurant-change.js';
import type { RestaurantChangeRepository } from '../repositories/restaurant-change.repository.js';
import { decideRestaurantChange } from './decide-restaurant-change.js';

export class RejectRestaurantChangeUseCase {
  constructor(
    private readonly restaurantChangeRepository: RestaurantChangeRepository,
  ) {}

  async execute(id: string): Promise<RestaurantChange> {
    return decideRestaurantChange(
      this.restaurantChangeRepository,
      id,
      'rejected',
    );
  }
}
