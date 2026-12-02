import type { StaticDocumentSpec } from '@fastify/swagger';
import { z } from 'zod';
import { paramsSchema as approveSuggestionParams } from './controllers/approve-suggestion.controller.js';
import { bodySchema as createRestaurantChangeBody } from './controllers/create-restaurant-change.controller.js';
import { restaurantChangeParamsSchema } from './controllers/restaurant-change-params.js';
import { paramsSchema as deleteRestaurantParams } from './controllers/delete-restaurant.controller.js';
import { paramsSchema as getRestaurantParams } from './controllers/get-restaurant.controller.js';
import { querySchema as listRestaurantsQuery } from './controllers/list-restaurants.controller.js';
import { bodySchema as createSuggestionBody } from './controllers/create-suggestion.controller.js';
import { bodySchema as loginBody } from './controllers/login.controller.js';
import { paramsSchema as rejectSuggestionParams } from './controllers/reject-suggestion.controller.js';
import { paramsSchema as retrySuggestionParams } from './controllers/retry-suggestion.controller.js';
import { restaurantBodySchema } from './controllers/restaurant-body.js';
import { paramsSchema as updateRestaurantParams } from './controllers/update-restaurant.controller.js';
import { SESSION_COOKIE_NAME } from './controllers/session-cookie.js';

type OpenApiDocument = Extract<
  StaticDocumentSpec['document'],
  { openapi: string }
>;
type Operation = NonNullable<
  NonNullable<OpenApiDocument['paths'][string]>['get']
>;
type Parameter = NonNullable<Operation['parameters']>[number];
type SchemaObject = Exclude<
  NonNullable<Extract<Parameter, { in: string }>['schema']>,
  { $ref: string }
>;
type Responses = Operation['responses'];

// The documentation describes what the client sends, so transforms are
// documented by their input type.
function toSchema(schema: z.ZodType): SchemaObject {
  return z.toJSONSchema(schema, {
    target: 'openapi-3.0',
    io: 'input',
    unrepresentable: 'any',
  }) as SchemaObject;
}

// Turns each property of a Zod object into a query or path parameter.
function toParameters(
  schema: z.ZodType,
  location: 'query' | 'path',
): Parameter[] {
  const { properties = {}, required = [] } = toSchema(schema);

  return Object.entries(properties).map(([name, property]) => ({
    name,
    in: location,
    required: location === 'path' || required.includes(name),
    schema: property,
  }));
}

function jsonBody(schema: z.ZodType): Operation['requestBody'] {
  return {
    required: true,
    content: { 'application/json': { schema: toSchema(schema) } },
  };
}

const errorResponses = {
  400: { description: 'Dados inválidos (VALIDATION_ERROR)' },
  401: { description: 'Não autenticado (UNAUTHENTICATED)' },
  404: { description: 'Restaurante não encontrado (RESTAURANT_NOT_FOUND)' },
} satisfies Responses;

const adminOnly = [{ sessionCookie: [] }];

export const openApiDocument: OpenApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Tem Veg Aí? API',
    version: '1.0.0',
    description:
      'API do mapa de restaurantes veganos de Florianópolis. As rotas de escrita exigem um admin logado: faça `POST /auth/login` e o cookie de sessão passa a ser enviado nas próximas chamadas.',
  },
  tags: [
    { name: 'restaurants', description: 'Restaurantes' },
    { name: 'neighborhoods', description: 'Bairros' },
    { name: 'suggestions', description: 'Sugestões de restaurantes' },
    {
      name: 'restaurant-changes',
      description: 'Sugestões de alteração de restaurantes',
    },
    { name: 'auth', description: 'Sessão do admin' },
    { name: 'health', description: 'Estado da API' },
  ],
  components: {
    securitySchemes: {
      sessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: SESSION_COOKIE_NAME,
      },
    },
  },
  paths: {
    '/restaurants': {
      get: {
        tags: ['restaurants'],
        summary: 'Lista restaurantes, com filtros opcionais',
        description:
          'Os quatro parâmetros da área do mapa (`minLat`, `maxLat`, `minLng`, `maxLng`) são enviados juntos ou nenhum. O bairro (`neighborhood`) e a busca por nome (`q`) ignoram maiúsculas e acentos. Sem `limit`, vêm todos os restaurantes; com ele, só os primeiros em ordem de nome.',
        parameters: toParameters(listRestaurantsQuery, 'query'),
        responses: {
          200: { description: 'Lista de restaurantes' },
          400: errorResponses[400],
        },
      },
      post: {
        tags: ['restaurants'],
        summary: 'Cria um restaurante',
        description:
          'Cada palavra do bairro (`neighborhood`) é salva com a primeira letra maiúscula e o resto minúsculo, exceto `da`, `de`, `do`, `das`, `dos` e `e`, que ficam minúsculos quando não são a primeira palavra.',
        security: adminOnly,
        requestBody: jsonBody(restaurantBodySchema),
        responses: {
          201: { description: 'Restaurante criado' },
          400: errorResponses[400],
          401: errorResponses[401],
        },
      },
    },
    '/restaurants/{id}': {
      get: {
        tags: ['restaurants'],
        summary: 'Detalhe de um restaurante',
        parameters: toParameters(getRestaurantParams, 'path'),
        responses: {
          200: { description: 'Restaurante' },
          400: errorResponses[400],
          404: errorResponses[404],
        },
      },
      put: {
        tags: ['restaurants'],
        summary: 'Substitui os dados de um restaurante',
        description:
          'Campos opcionais ausentes são apagados. Cada palavra do bairro (`neighborhood`) é salva com a primeira letra maiúscula e o resto minúsculo, exceto `da`, `de`, `do`, `das`, `dos` e `e`, que ficam minúsculos quando não são a primeira palavra.',
        security: adminOnly,
        parameters: toParameters(updateRestaurantParams, 'path'),
        requestBody: jsonBody(restaurantBodySchema),
        responses: {
          200: { description: 'Restaurante atualizado' },
          ...errorResponses,
        },
      },
      delete: {
        tags: ['restaurants'],
        summary: 'Remove um restaurante',
        security: adminOnly,
        parameters: toParameters(deleteRestaurantParams, 'path'),
        responses: {
          204: { description: 'Restaurante removido' },
          ...errorResponses,
        },
      },
    },
    '/neighborhoods': {
      get: {
        tags: ['neighborhoods'],
        summary: 'Lista os bairros com restaurantes',
        description:
          'Cada bairro vem uma vez só, sem diferenciar maiúsculas nem acentos, com a área (`bounds`) que cobre os seus restaurantes. O nome é a grafia usada pela maioria dos restaurantes do bairro (no empate, a com acento) e serve para o filtro `neighborhood` de `GET /restaurants`.',
        responses: { 200: { description: 'Lista de bairros' } },
      },
    },
    '/suggestions': {
      get: {
        tags: ['suggestions'],
        summary: 'Lista as sugestões, das mais novas para as mais antigas',
        security: adminOnly,
        responses: {
          200: { description: 'Lista de sugestões' },
          401: errorResponses[401],
        },
      },
      post: {
        tags: ['suggestions'],
        summary: 'Envia a sugestão de um restaurante',
        description:
          'Aberta ao visitante, sem login. O texto (`text`), com o nome ou um link do restaurante, tem até 300 caracteres depois de tirar os espaços das pontas. Cada IP envia até 5 sugestões por hora. Depois da resposta, a IA pesquisa o restaurante e a sugestão passa a `processing` e termina em `ready`, com o rascunho (`draft`), ou em `failed`, com o motivo (`error`). São até 20 processamentos por dia; os que passam disso terminam em `failed`.',
        requestBody: jsonBody(createSuggestionBody),
        responses: {
          201: { description: 'Sugestão criada, com status `pending`' },
          400: errorResponses[400],
          429: { description: 'Muitos envios (TOO_MANY_REQUESTS)' },
        },
      },
    },
    '/suggestions/{id}/reject': {
      post: {
        tags: ['suggestions'],
        summary: 'Recusa uma sugestão',
        description:
          'Vale para sugestões `pending`, `ready` ou `failed`; as demais respondem 409.',
        security: adminOnly,
        parameters: toParameters(rejectSuggestionParams, 'path'),
        responses: {
          200: { description: 'Sugestão recusada' },
          400: errorResponses[400],
          401: errorResponses[401],
          404: {
            description: 'Sugestão não encontrada (SUGGESTION_NOT_FOUND)',
          },
          409: {
            description:
              'A sugestão não pode ser recusada no status atual (INVALID_SUGGESTION_STATUS)',
          },
        },
      },
    },
    '/suggestions/{id}/approve': {
      post: {
        tags: ['suggestions'],
        summary: 'Aprova uma sugestão e cria o restaurante',
        description:
          'Vale para sugestões `ready`; as demais respondem 409. O corpo é o mesmo de `POST /restaurants`, com o rascunho revisado pelo admin. O restaurante é criado e a sugestão passa a `approved`, com o `restaurantId` dele.',
        security: adminOnly,
        parameters: toParameters(approveSuggestionParams, 'path'),
        requestBody: jsonBody(restaurantBodySchema),
        responses: {
          201: {
            description: 'Restaurante criado e sugestão aprovada',
          },
          400: errorResponses[400],
          401: errorResponses[401],
          404: {
            description: 'Sugestão não encontrada (SUGGESTION_NOT_FOUND)',
          },
          409: {
            description:
              'A sugestão não pode ser aprovada no status atual (INVALID_SUGGESTION_STATUS)',
          },
        },
      },
    },
    '/suggestions/{id}/process': {
      post: {
        tags: ['suggestions'],
        summary: 'Processa de novo uma sugestão',
        description:
          'Vale para sugestões `failed` e para as `processing` sem atualização há mais de 10 minutos, que ficaram presas; as demais respondem 409. A sugestão volta a `pending` e a IA a processa depois da resposta.',
        security: adminOnly,
        parameters: toParameters(retrySuggestionParams, 'path'),
        responses: {
          202: {
            description: 'Sugestão de volta na fila, com status `pending`',
          },
          400: errorResponses[400],
          401: errorResponses[401],
          404: {
            description: 'Sugestão não encontrada (SUGGESTION_NOT_FOUND)',
          },
          409: {
            description:
              'A sugestão não pode ser processada de novo no status atual (INVALID_SUGGESTION_STATUS)',
          },
        },
      },
    },
    '/restaurants/{id}/changes': {
      post: {
        tags: ['restaurant-changes'],
        summary: 'Sugere uma alteração em um restaurante',
        description:
          'Aberta ao visitante, sem login. O texto (`text`) diz o que está errado ou mudou, em até 300 caracteres depois de tirar os espaços das pontas. Cada IP envia até 3 alterações por hora. A alteração nasce `pending`, e o admin a confere no painel.',
        parameters: toParameters(restaurantChangeParamsSchema, 'path'),
        requestBody: jsonBody(createRestaurantChangeBody),
        responses: {
          201: { description: 'Alteração criada, com status `pending`' },
          400: errorResponses[400],
          404: errorResponses[404],
          429: { description: 'Muitos envios (TOO_MANY_REQUESTS)' },
        },
      },
    },
    '/restaurant-changes': {
      get: {
        tags: ['restaurant-changes'],
        summary: 'Lista as alterações, das mais novas para as mais antigas',
        description:
          'Cada alteração vem com o nome do restaurante (`restaurantName`).',
        security: adminOnly,
        responses: {
          200: { description: 'Lista de alterações' },
          401: errorResponses[401],
        },
      },
    },
    '/restaurant-changes/{id}/apply': {
      post: {
        tags: ['restaurant-changes'],
        summary: 'Marca uma alteração como aplicada',
        description:
          'O admin edita o restaurante pelo formulário de edição e depois marca a alteração. Só vale para alterações `pending`; as demais respondem 409.',
        security: adminOnly,
        parameters: toParameters(restaurantChangeParamsSchema, 'path'),
        responses: {
          200: { description: 'Alteração marcada como aplicada' },
          400: errorResponses[400],
          401: errorResponses[401],
          404: {
            description:
              'Alteração não encontrada (RESTAURANT_CHANGE_NOT_FOUND)',
          },
          409: {
            description:
              'A alteração não pode ser decidida no status atual (INVALID_RESTAURANT_CHANGE_STATUS)',
          },
        },
      },
    },
    '/restaurant-changes/{id}/reject': {
      post: {
        tags: ['restaurant-changes'],
        summary: 'Recusa uma alteração',
        description:
          'Só vale para alterações `pending`; as demais respondem 409.',
        security: adminOnly,
        parameters: toParameters(restaurantChangeParamsSchema, 'path'),
        responses: {
          200: { description: 'Alteração recusada' },
          400: errorResponses[400],
          401: errorResponses[401],
          404: {
            description:
              'Alteração não encontrada (RESTAURANT_CHANGE_NOT_FOUND)',
          },
          409: {
            description:
              'A alteração não pode ser decidida no status atual (INVALID_RESTAURANT_CHANGE_STATUS)',
          },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['auth'],
        summary: 'Entra como admin e grava o cookie de sessão',
        requestBody: jsonBody(loginBody),
        responses: {
          200: { description: 'Admin logado; cookie de sessão gravado' },
          400: errorResponses[400],
          401: {
            description: 'E-mail ou senha inválidos (INVALID_CREDENTIALS)',
          },
          429: { description: 'Muitas tentativas (TOO_MANY_REQUESTS)' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['auth'],
        summary: 'Sai e apaga o cookie de sessão',
        responses: { 204: { description: 'Cookie de sessão apagado' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['auth'],
        summary: 'Admin da sessão atual',
        security: adminOnly,
        responses: {
          200: { description: 'Admin logado' },
          401: errorResponses[401],
        },
      },
    },
    '/health': {
      get: {
        tags: ['health'],
        summary: 'Informa se a API e o banco estão no ar',
        responses: {
          200: { description: 'API e banco no ar' },
          503: { description: 'Banco fora do ar' },
        },
      },
    },
  },
};
