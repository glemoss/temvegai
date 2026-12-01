import { describe, expect, it } from 'vitest';
import type { RestaurantChange } from '../entities/restaurant-change.js';
import { InMemoryRestaurantChangeRepository } from '../repositories/in-memory/in-memory-restaurant-change.repository.js';
import { InMemoryRestaurantRepository } from '../repositories/in-memory/in-memory-restaurant.repository.js';
import { ListRestaurantChangesUseCase } from './list-restaurant-changes.use-case.js';

describe('ListRestaurantChangesUseCase', () => {
  it('lists the newest first, with the name of the restaurant', async () => {
    const restaurantRepository = new InMemoryRestaurantRepository();
    const restaurant = await restaurantRepository.create({
      name: 'Kairú',
      description: null,
      type: 'fully_vegan',
      address: 'Rodovia Dr. Antônio Luiz Moura Gonzaga, 4703',
      neighborhood: 'rio tavares',
      latitude: -27.661458,
      longitude: -48.499222,
      phone: null,
      website: null,
      instagram: null,
      openingHours: null,
    });
    const older: RestaurantChange = {
      id: '3f1c9a7e-2b4d-4e8f-a6c1-5d7e9b0a2c4f',
      restaurantId: restaurant.id,
      text: 'Telefone antigo',
      status: 'pending',
      createdAt: new Date('2026-11-01T12:00:00Z'),
      updatedAt: new Date('2026-11-01T12:00:00Z'),
    };
    const newer: RestaurantChange = {
      ...older,
      id: '9d4e2f1a-7c3b-4a5e-8f6d-1b2c3d4e5f60',
      text: 'Horário novo',
      createdAt: new Date('2026-11-02T12:00:00Z'),
    };
    const useCase = new ListRestaurantChangesUseCase(
      new InMemoryRestaurantChangeRepository([older, newer]),
      restaurantRepository,
    );

    const changes = await useCase.execute();

    expect(changes.map(({ text }) => text)).toEqual([
      'Horário novo',
      'Telefone antigo',
    ]);
    expect(changes[0]?.restaurantName).toBe('Kairú');
  });
});
