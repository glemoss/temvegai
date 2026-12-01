import { randomUUID } from 'node:crypto';
import type {
  RestaurantChange,
  RestaurantChangeDecision,
} from '../../entities/restaurant-change.js';
import type { RestaurantChangeRepository } from '../restaurant-change.repository.js';

export class InMemoryRestaurantChangeRepository implements RestaurantChangeRepository {
  private readonly changes: RestaurantChange[];

  constructor(changes: RestaurantChange[] = []) {
    this.changes = changes.map((change) => ({ ...change }));
  }

  async create(restaurantId: string, text: string): Promise<RestaurantChange> {
    const now = new Date();
    const change: RestaurantChange = {
      id: randomUUID(),
      restaurantId,
      text,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    this.changes.push(change);
    return { ...change };
  }

  // Sorting keeps the insertion order on equal dates, so the reverse puts the
  // last created first among changes created in the same millisecond.
  async findAll(): Promise<RestaurantChange[]> {
    return [...this.changes]
      .reverse()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((change) => ({ ...change }));
  }

  async findById(id: string): Promise<RestaurantChange | null> {
    const change = this.changes.find((stored) => stored.id === id);
    return change ? { ...change } : null;
  }

  async decide(
    id: string,
    decision: RestaurantChangeDecision,
  ): Promise<RestaurantChange | null> {
    const change = this.changes.find(
      (stored) => stored.id === id && stored.status === 'pending',
    );
    if (!change) {
      return null;
    }

    change.status = decision;
    change.updatedAt = new Date();
    return { ...change };
  }
}
