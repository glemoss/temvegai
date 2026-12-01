import type {
  RestaurantChange,
  RestaurantChangeDecision,
} from '../entities/restaurant-change.js';
import type { RestaurantChangeRepository } from '../repositories/restaurant-change.repository.js';
import { InvalidRestaurantChangeStatusError } from './errors/invalid-restaurant-change-status.error.js';
import { RestaurantChangeNotFoundError } from './errors/restaurant-change-not-found.error.js';

// Shared by applying and rejecting. The repository checks the pending status
// again on update, so two decisions for the same change cannot both win.
export async function decideRestaurantChange(
  repository: RestaurantChangeRepository,
  id: string,
  decision: RestaurantChangeDecision,
): Promise<RestaurantChange> {
  const change = await repository.findById(id);
  if (!change) {
    throw new RestaurantChangeNotFoundError();
  }
  if (change.status !== 'pending') {
    throw new InvalidRestaurantChangeStatusError();
  }

  const decided = await repository.decide(id, decision);
  if (!decided) {
    throw new InvalidRestaurantChangeStatusError();
  }
  return decided;
}
