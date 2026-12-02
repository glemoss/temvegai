export class RestaurantChangeNotFoundError extends Error {
  constructor() {
    super('Restaurant change not found');
    this.name = 'RestaurantChangeNotFoundError';
  }
}
