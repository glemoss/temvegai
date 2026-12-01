import type { FastifyReply, FastifyRequest } from 'fastify';
import { restaurantChangeParamsSchema } from './restaurant-change-params.js';
import type { RejectRestaurantChangeUseCase } from '../use-cases/reject-restaurant-change.use-case.js';

export class RejectRestaurantChangeController {
  constructor(
    private readonly rejectRestaurantChange: RejectRestaurantChangeUseCase,
  ) {}

  handle = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> => {
    const { id } = restaurantChangeParamsSchema.parse(request.params);

    const change = await this.rejectRestaurantChange.execute(id);

    return reply.status(200).send({ change });
  };
}
