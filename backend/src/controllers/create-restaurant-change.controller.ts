import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { restaurantChangeParamsSchema } from './restaurant-change-params.js';
import type { CreateRestaurantChangeUseCase } from '../use-cases/create-restaurant-change.use-case.js';

export const bodySchema = z.strictObject({
  text: z.string().trim().min(1).max(300),
});

export class CreateRestaurantChangeController {
  constructor(
    private readonly createRestaurantChange: CreateRestaurantChangeUseCase,
  ) {}

  handle = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> => {
    const { id } = restaurantChangeParamsSchema.parse(request.params);
    const { text } = bodySchema.parse(request.body);

    const change = await this.createRestaurantChange.execute(id, text);

    return reply.status(201).send({ change });
  };
}
