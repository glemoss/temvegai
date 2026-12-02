import { describe, expect, it } from 'vitest';
import { InMemoryRestaurantChangeRepository } from '../repositories/in-memory/in-memory-restaurant-change.repository.js';
import { InMemoryRestaurantRepository } from '../repositories/in-memory/in-memory-restaurant.repository.js';
import { CreateRestaurantChangeUseCase } from './create-restaurant-change.use-case.js';
import { RestaurantNotFoundError } from './errors/restaurant-not-found.error.js';
import { restaurantData } from './restaurant-change.fixtures.js';

describe('CreateRestaurantChangeUseCase', () => {
  it('creates a pending change for an existing restaurant', async () => {
    const restaurantRepository = new InMemoryRestaurantRepository();
    const restaurant = await restaurantRepository.create(restaurantData);
    const changeRepository = new InMemoryRestaurantChangeRepository();
    const useCase = new CreateRestaurantChangeUseCase(
      restaurantRepository,
      changeRepository,
    );

    const change = await useCase.execute(restaurant.id, 'Mudou o horário');

    expect(change).toMatchObject({
      restaurantId: restaurant.id,
      text: 'Mudou o horário',
      status: 'pending',
    });
    expect(await changeRepository.findById(change.id)).toEqual(change);
  });

  it('refuses a restaurant that does not exist', async () => {
    const useCase = new CreateRestaurantChangeUseCase(
      new InMemoryRestaurantRepository(),
      new InMemoryRestaurantChangeRepository(),
    );

    await expect(
      useCase.execute('0b8f6c2e-5d1a-4e7b-9c3f-2a6d8e4b1f70', 'Mudou'),
    ).rejects.toBeInstanceOf(RestaurantNotFoundError);
  });
});
