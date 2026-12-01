import type { FastifyReply, FastifyRequest } from 'fastify';
import { restaurantChangeParamsSchema } from './restaurant-change-params.js';
import type { ApplyRestaurantChangeUseCase } from '../use-cases/apply-restaurant-change.use-case.js';

export class ApplyRestaurantChangeController {
  constructor(
    private readonly applyRestaurantChange: ApplyRestaurantChangeUseCase,
  ) {}

  handle = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> => {
    const { id } = restaurantChangeParamsSchema.parse(request.params);

    const change = await this.applyRestaurantChange.execute(id);

    return reply.status(200).send({ change });
  };
}
