import type { FastifyInstance } from 'fastify';
import { authenticate } from '../authenticate.js';
import type { ApplyRestaurantChangeController } from '../controllers/apply-restaurant-change.controller.js';
import type { CreateRestaurantChangeController } from '../controllers/create-restaurant-change.controller.js';
import type { ListRestaurantChangesController } from '../controllers/list-restaurant-changes.controller.js';
import type { RejectRestaurantChangeController } from '../controllers/reject-restaurant-change.controller.js';

// Its own counter, apart from the suggestions of new restaurants.
export const RESTAURANT_CHANGE_RATE_LIMIT = { max: 3, timeWindow: '1 hour' };

interface RestaurantChangesRoutesOptions {
  createRestaurantChangeController: CreateRestaurantChangeController;
  listRestaurantChangesController: ListRestaurantChangesController;
  applyRestaurantChangeController: ApplyRestaurantChangeController;
  rejectRestaurantChangeController: RejectRestaurantChangeController;
}

export async function restaurantChangesRoutes(
  app: FastifyInstance,
  {
    createRestaurantChangeController,
    listRestaurantChangesController,
    applyRestaurantChangeController,
    rejectRestaurantChangeController,
  }: RestaurantChangesRoutesOptions,
): Promise<void> {
  app.post(
    '/restaurants/:id/changes',
    { config: { rateLimit: RESTAURANT_CHANGE_RATE_LIMIT } },
    createRestaurantChangeController.handle,
  );
  app.get(
    '/restaurant-changes',
    { preHandler: authenticate },
    listRestaurantChangesController.handle,
  );
  app.post(
    '/restaurant-changes/:id/apply',
    { preHandler: authenticate },
    applyRestaurantChangeController.handle,
  );
  app.post(
    '/restaurant-changes/:id/reject',
    { preHandler: authenticate },
    rejectRestaurantChangeController.handle,
  );
}
