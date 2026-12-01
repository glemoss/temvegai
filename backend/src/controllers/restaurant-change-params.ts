import { z } from 'zod';

export const restaurantChangeParamsSchema = z.object({
  id: z.uuid(),
});
