import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyRestaurantChange,
  createRestaurantChange,
  RestaurantChangeStatusError,
  TooManyRestaurantChangesError,
} from './restaurantChanges';

function respond(status: number, body: unknown = {}) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('restaurant changes API', () => {
  it('posts the change to the restaurant', async () => {
    respond(201, { change: {} });

    await createRestaurantChange(
      '6a2e5bcb-a4ae-4450-b16d-38e999a29c59',
      'Mudou',
    );

    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(String(url)).toMatch(
      /\/restaurants\/6a2e5bcb-a4ae-4450-b16d-38e999a29c59\/changes$/,
    );
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ text: 'Mudou' }));
  });

  it('reports too many changes from the same visitor', async () => {
    respond(429);

    await expect(createRestaurantChange('id', 'Mudou')).rejects.toBeInstanceOf(
      TooManyRestaurantChangesError,
    );
  });

  it('reports a change that was already decided', async () => {
    respond(409);

    await expect(applyRestaurantChange('id')).rejects.toBeInstanceOf(
      RestaurantChangeStatusError,
    );
  });
});
