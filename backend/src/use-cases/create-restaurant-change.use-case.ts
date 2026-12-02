import type { RestaurantChange } from '../entities/restaurant-change.js';
import type { RestaurantChangeRepository } from '../repositories/restaurant-change.repository.js';
import type { RestaurantRepository } from '../repositories/restaurant.repository.js';
import { RestaurantNotFoundError } from './errors/restaurant-not-found.error.js';

export class CreateRestaurantChangeUseCase {
  constructor(
    private readonly restaurantRepository: RestaurantRepository,
    private readonly restaurantChangeRepository: RestaurantChangeRepository,
  ) {}

  async execute(restaurantId: string, text: string): Promise<RestaurantChange> {
    const restaurant = await this.restaurantRepository.findById(restaurantId);
    if (!restaurant) {
      throw new RestaurantNotFoundError();
    }

    return this.restaurantChangeRepository.create(restaurantId, text);
  }
}
