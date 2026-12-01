import { describe, expect, it } from 'vitest';
import type { RestaurantChange } from '../entities/restaurant-change.js';
import { InMemoryRestaurantChangeRepository } from '../repositories/in-memory/in-memory-restaurant-change.repository.js';
import { ApplyRestaurantChangeUseCase } from './apply-restaurant-change.use-case.js';
import { InvalidRestaurantChangeStatusError } from './errors/invalid-restaurant-change-status.error.js';
import { RestaurantChangeNotFoundError } from './errors/restaurant-change-not-found.error.js';
import { RejectRestaurantChangeUseCase } from './reject-restaurant-change.use-case.js';

const id = '3f1c9a7e-2b4d-4e8f-a6c1-5d7e9b0a2c4f';

function changeWith(status: RestaurantChange['status']): RestaurantChange {
  return {
    id,
    restaurantId: '6a2e5bcb-a4ae-4450-b16d-38e999a29c59',
    text: 'Mudou o horário',
    status,
    createdAt: new Date('2026-11-01T12:00:00Z'),
    updatedAt: new Date('2026-11-01T12:00:00Z'),
  };
}

describe('ApplyRestaurantChangeUseCase', () => {
  it('marks a pending change as applied', async () => {
    const repository = new InMemoryRestaurantChangeRepository([
      changeWith('pending'),
    ]);

    const change = await new ApplyRestaurantChangeUseCase(repository).execute(
      id,
    );

    expect(change.status).toBe('applied');
    expect((await repository.findById(id))?.status).toBe('applied');
  });

  it('refuses a change that was already decided', async () => {
    const repository = new InMemoryRestaurantChangeRepository([
      changeWith('rejected'),
    ]);

    await expect(
      new ApplyRestaurantChangeUseCase(repository).execute(id),
    ).rejects.toBeInstanceOf(InvalidRestaurantChangeStatusError);
  });

  it('refuses a change that does not exist', async () => {
    await expect(
      new ApplyRestaurantChangeUseCase(
        new InMemoryRestaurantChangeRepository(),
      ).execute(id),
    ).rejects.toBeInstanceOf(RestaurantChangeNotFoundError);
  });
});

describe('RejectRestaurantChangeUseCase', () => {
  it('marks a pending change as rejected', async () => {
    const repository = new InMemoryRestaurantChangeRepository([
      changeWith('pending'),
    ]);

    const change = await new RejectRestaurantChangeUseCase(repository).execute(
      id,
    );

    expect(change.status).toBe('rejected');
  });

  it('refuses a change that was already applied', async () => {
    const repository = new InMemoryRestaurantChangeRepository([
      changeWith('applied'),
    ]);

    await expect(
      new RejectRestaurantChangeUseCase(repository).execute(id),
    ).rejects.toBeInstanceOf(InvalidRestaurantChangeStatusError);
  });
});
