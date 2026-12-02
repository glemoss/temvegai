import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app.js';
import { InMemoryRestaurantChangeRepository } from '../repositories/in-memory/in-memory-restaurant-change.repository.js';
import { InMemoryRestaurantRepository } from '../repositories/in-memory/in-memory-restaurant.repository.js';
import { InMemorySuggestionRepository } from '../repositories/in-memory/in-memory-suggestion.repository.js';
import { InMemoryUserRepository } from '../repositories/in-memory/in-memory-user.repository.js';
import { InMemoryRestaurantDraftGenerator } from '../services/in-memory-restaurant-draft-generator.js';
import { restaurantData } from '../use-cases/restaurant-change.fixtures.js';

const email = 'admin@temveg.ai';
const password = 'correct-horse-battery';
const unknownId = '0b8f6c2e-5d1a-4e7b-9c3f-2a6d8e4b1f70';

let app: FastifyInstance;
let token: string;
let restaurantId: string;

beforeEach(async () => {
  const restaurantRepository = new InMemoryRestaurantRepository();
  restaurantId = (await restaurantRepository.create(restaurantData)).id;
  const userRepository = new InMemoryUserRepository();
  await userRepository.create({ email, passwordHash: `hashed:${password}` });
  app = buildApp({
    checkDatabase: async () => true,
    restaurantRepository,
    restaurantChangeRepository: new InMemoryRestaurantChangeRepository(),
    suggestionRepository: new InMemorySuggestionRepository(),
    userRepository,
    passwordHasher: {
      hash: async (plain) => `hashed:${plain}`,
      verify: async (hash, plain) => hash === `hashed:${plain}`,
    },
    restaurantDraftGenerator: new InMemoryRestaurantDraftGenerator(),
    runInBackground: () => {},
    jwtSecret: 'a'.repeat(32),
    cookieSecure: false,
    corsOrigin: 'http://localhost:5173',
  });
  await app.ready();

  const response = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password },
  });
  const cookie = response.cookies.find(({ name }) => name === 'token');
  if (!cookie) {
    throw new Error('login did not set the session cookie');
  }
  token = cookie.value;
});

afterEach(async () => {
  await app.close();
});

function suggestChange(id: string, text: string) {
  return app.inject({
    method: 'POST',
    url: `/restaurants/${id}/changes`,
    payload: { text },
  });
}

async function createChange(text = 'Mudou o horário') {
  const response = await suggestChange(restaurantId, text);
  return response.json().change as { id: string };
}

describe('POST /restaurants/:id/changes', () => {
  it('creates a pending change without a session', async () => {
    const response = await suggestChange(restaurantId, '  Mudou o horário  ');

    expect(response.statusCode).toBe(201);
    expect(response.json().change).toMatchObject({
      restaurantId,
      text: 'Mudou o horário',
      status: 'pending',
    });
  });

  it('responds 404 for a restaurant that does not exist', async () => {
    const response = await suggestChange(unknownId, 'Mudou');

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('RESTAURANT_NOT_FOUND');
  });

  it('responds 400 for an empty text', async () => {
    const response = await suggestChange(restaurantId, '   ');

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('responds 429 after 3 changes from the same IP, and leaves the suggestions limit alone', async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      expect(
        (await suggestChange(restaurantId, `Mudança ${attempt}`)).statusCode,
      ).toBe(201);
    }

    expect((await suggestChange(restaurantId, 'Mudança 4')).statusCode).toBe(
      429,
    );
    const suggestion = await app.inject({
      method: 'POST',
      url: '/suggestions',
      payload: { text: 'Kairú, no Rio Tavares' },
    });
    expect(suggestion.statusCode).toBe(201);
  });
});

describe('GET /restaurant-changes', () => {
  it('requires the admin session', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/restaurant-changes',
    });

    expect(response.statusCode).toBe(401);
  });

  it('lists the changes with the restaurant name', async () => {
    await createChange();

    const response = await app.inject({
      method: 'GET',
      url: '/restaurant-changes',
      cookies: { token },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().changes).toEqual([
      expect.objectContaining({
        text: 'Mudou o horário',
        status: 'pending',
        restaurantName: 'Kairú',
      }),
    ]);
  });
});

describe('POST /restaurant-changes/:id/apply and /reject', () => {
  it('marks a change as applied, once', async () => {
    const { id } = await createChange();

    const first = await app.inject({
      method: 'POST',
      url: `/restaurant-changes/${id}/apply`,
      cookies: { token },
    });
    expect(first.statusCode).toBe(200);
    expect(first.json().change.status).toBe('applied');

    const second = await app.inject({
      method: 'POST',
      url: `/restaurant-changes/${id}/reject`,
      cookies: { token },
    });
    expect(second.statusCode).toBe(409);
    expect(second.json().error.code).toBe('INVALID_RESTAURANT_CHANGE_STATUS');
  });

  it('marks a change as rejected', async () => {
    const { id } = await createChange();

    const response = await app.inject({
      method: 'POST',
      url: `/restaurant-changes/${id}/reject`,
      cookies: { token },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().change.status).toBe('rejected');
  });

  it('responds 404 for a change that does not exist', async () => {
    const response = await app.inject({
      method: 'POST',
      url: `/restaurant-changes/${unknownId}/apply`,
      cookies: { token },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('RESTAURANT_CHANGE_NOT_FOUND');
  });

  it('requires the admin session', async () => {
    const { id } = await createChange();

    const response = await app.inject({
      method: 'POST',
      url: `/restaurant-changes/${id}/apply`,
    });

    expect(response.statusCode).toBe(401);
  });
});
