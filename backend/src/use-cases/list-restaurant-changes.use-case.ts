import type { RestaurantChangeListItem } from '../entities/restaurant-change.js';
import type { RestaurantChangeRepository } from '../repositories/restaurant-change.repository.js';
import type { RestaurantRepository } from '../repositories/restaurant.repository.js';

export class ListRestaurantChangesUseCase {
  constructor(
    private readonly restaurantChangeRepository: RestaurantChangeRepository,
    private readonly restaurantRepository: RestaurantRepository,
  ) {}

  async execute(): Promise<RestaurantChangeListItem[]> {
    const [changes, restaurants] = await Promise.all([
      this.restaurantChangeRepository.findAll(),
      this.restaurantRepository.findAll({}),
    ]);
    const names = new Map(
      restaurants.map((restaurant) => [restaurant.id, restaurant.name]),
    );

    // A change always has its restaurant: removing one removes its changes.
    return changes.map((change) => ({
      ...change,
      restaurantName: names.get(change.restaurantId) ?? '',
    }));
  }
}
