import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ListRestaurantChangesUseCase } from '../use-cases/list-restaurant-changes.use-case.js';

export class ListRestaurantChangesController {
  constructor(
    private readonly listRestaurantChanges: ListRestaurantChangesUseCase,
  ) {}

  handle = async (
    _request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<FastifyReply> => {
    const changes = await this.listRestaurantChanges.execute();

    return reply.status(200).send({ changes });
  };
}
