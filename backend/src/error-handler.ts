import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { InvalidCredentialsError } from './use-cases/errors/invalid-credentials.error.js';
import { InvalidSuggestionStatusError } from './use-cases/errors/invalid-suggestion-status.error.js';
import { InvalidRestaurantChangeStatusError } from './use-cases/errors/invalid-restaurant-change-status.error.js';
import { RestaurantChangeNotFoundError } from './use-cases/errors/restaurant-change-not-found.error.js';
import { RestaurantNotFoundError } from './use-cases/errors/restaurant-not-found.error.js';
import { SuggestionNotFoundError } from './use-cases/errors/suggestion-not-found.error.js';
import { UnauthenticatedError } from './use-cases/errors/unauthenticated.error.js';

interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: { field: string; message: string }[];
  };
}

// Zod reports all unknown fields of an object in one issue, with the object
// as the path, so each unknown field becomes a detail of its own.
function validationDetails(error: ZodError): ErrorBody['error']['details'] {
  return error.issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys'
      ? issue.keys.map((key) => ({
          field: [...issue.path, key].join('.'),
          message: 'Campo desconhecido.',
        }))
      : [{ field: issue.path.join('.'), message: issue.message }],
  );
}

function errorBody(
  code: string,
  message: string,
  details?: ErrorBody['error']['details'],
): ErrorBody {
  return { error: { code, message, ...(details && { details }) } };
}

export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  if (error instanceof ZodError) {
    return reply
      .status(400)
      .send(
        errorBody(
          'VALIDATION_ERROR',
          'Dados inválidos.',
          validationDetails(error),
        ),
      );
  }

  if (error instanceof RestaurantNotFoundError) {
    return reply
      .status(404)
      .send(errorBody('RESTAURANT_NOT_FOUND', 'Restaurante não encontrado.'));
  }

  if (error instanceof RestaurantChangeNotFoundError) {
    return reply
      .status(404)
      .send(
        errorBody('RESTAURANT_CHANGE_NOT_FOUND', 'Alteração não encontrada.'),
      );
  }

  if (error instanceof InvalidRestaurantChangeStatusError) {
    return reply
      .status(409)
      .send(
        errorBody(
          'INVALID_RESTAURANT_CHANGE_STATUS',
          'A alteração não pode ser mudada no status atual.',
        ),
      );
  }

  if (error instanceof SuggestionNotFoundError) {
    return reply
      .status(404)
      .send(errorBody('SUGGESTION_NOT_FOUND', 'Sugestão não encontrada.'));
  }

  if (error instanceof InvalidSuggestionStatusError) {
    return reply
      .status(409)
      .send(
        errorBody(
          'INVALID_SUGGESTION_STATUS',
          'A sugestão não pode ser alterada no status atual.',
        ),
      );
  }

  if (error instanceof InvalidCredentialsError) {
    return reply
      .status(401)
      .send(errorBody('INVALID_CREDENTIALS', 'E-mail ou senha inválidos.'));
  }

  if (error instanceof UnauthenticatedError) {
    return reply
      .status(401)
      .send(errorBody('UNAUTHENTICATED', 'Não autenticado.'));
  }

  // Raised by @fastify/rate-limit when the login attempts or the suggestions
  // sent are exceeded.
  if (error.statusCode === 429) {
    return reply
      .status(429)
      .send(
        errorBody(
          'TOO_MANY_REQUESTS',
          'Muitas tentativas. Tente novamente mais tarde.',
        ),
      );
  }

  // Errors raised by Fastify itself, such as a malformed JSON body.
  if (error.statusCode !== undefined && error.statusCode < 500) {
    return reply
      .status(error.statusCode)
      .send(errorBody('BAD_REQUEST', 'Requisição inválida.'));
  }

  request.log.error(error);
  return reply
    .status(500)
    .send(errorBody('INTERNAL_ERROR', 'Erro interno do servidor.'));
}

export function notFoundHandler(
  _request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  return reply
    .status(404)
    .send(errorBody('ROUTE_NOT_FOUND', 'Rota não encontrada.'));
}
