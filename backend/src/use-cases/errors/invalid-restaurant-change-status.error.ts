// Only a pending change can be decided, and only once.
export class InvalidRestaurantChangeStatusError extends Error {
  constructor() {
    super('Restaurant change is not pending');
    this.name = 'InvalidRestaurantChangeStatusError';
  }
}
