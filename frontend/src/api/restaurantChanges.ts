import { config } from '../config';
import { UnauthenticatedError } from './restaurants';

export type RestaurantChangeStatus = 'pending' | 'applied' | 'rejected';

// Dates come from the API as ISO text.
export interface RestaurantChange {
  id: string;
  restaurantId: string;
  text: string;
  status: RestaurantChangeStatus;
  createdAt: string;
  updatedAt: string;
}

// The list shown to the admin, with the name of the restaurant.
export interface RestaurantChangeListItem extends RestaurantChange {
  restaurantName: string;
}

// The change is not in the API anymore.
export class RestaurantChangeNotFoundError extends Error {
  constructor() {
    super('Alteração não encontrada.');
    this.name = 'RestaurantChangeNotFoundError';
  }
}

// The change was already decided, as in another tab.
export class RestaurantChangeStatusError extends Error {
  constructor() {
    super('A alteração mudou de status.');
    this.name = 'RestaurantChangeStatusError';
  }
}

// The visitor sent too many changes in the last hour.
export class TooManyRestaurantChangesError extends Error {
  constructor() {
    super('Muitas alterações enviadas. Tente novamente mais tarde.');
    this.name = 'TooManyRestaurantChangesError';
  }
}

// Sent by a visitor, who has no session, so no cookie goes with it.
export async function createRestaurantChange(
  restaurantId: string,
  text: string,
): Promise<void> {
  const response = await fetch(
    `${config.apiUrl}/restaurants/${encodeURIComponent(restaurantId)}/changes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    },
  );

  if (response.status === 429) throw new TooManyRestaurantChangesError();
  if (!response.ok) {
    throw new Error(`POST /restaurants/changes respondeu ${response.status}`);
  }
}

export async function fetchRestaurantChanges(
  signal?: AbortSignal,
): Promise<RestaurantChangeListItem[]> {
  const response = await fetch(`${config.apiUrl}/restaurant-changes`, {
    signal,
    credentials: 'include',
  });

  if (response.status === 401) throw new UnauthenticatedError();
  if (!response.ok) {
    throw new Error(`GET /restaurant-changes respondeu ${response.status}`);
  }

  const body = (await response.json()) as {
    changes: RestaurantChangeListItem[];
  };
  return body.changes;
}

async function decide(
  id: string,
  action: 'apply' | 'reject',
): Promise<RestaurantChange> {
  const path = `/restaurant-changes/${encodeURIComponent(id)}/${action}`;
  const response = await fetch(`${config.apiUrl}${path}`, {
    method: 'POST',
    credentials: 'include',
  });

  if (response.status === 401) throw new UnauthenticatedError();
  if (response.status === 404) throw new RestaurantChangeNotFoundError();
  if (response.status === 409) throw new RestaurantChangeStatusError();
  if (!response.ok) {
    throw new Error(`POST ${path} respondeu ${response.status}`);
  }

  const body = (await response.json()) as { change: RestaurantChange };
  return body.change;
}

// The admin has edited the restaurant by hand; this only records it.
export function applyRestaurantChange(id: string): Promise<RestaurantChange> {
  return decide(id, 'apply');
}

export function rejectRestaurantChange(id: string): Promise<RestaurantChange> {
  return decide(id, 'reject');
}
