export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Heritage Route Digital Guide API',
    version: '1.0.0',
    description:
      'REST API for the Heritage Route Digital Guide Platform covering destinations across India, heritage routes, historical timelines, AR content, multimedia, translations, user favourites/visits, and analytics.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          fields: { type: 'object', additionalProperties: { type: 'string' } },
        },
      },
      Destination: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          city: { type: 'string' },
          state: { type: 'string' },
          region: { type: 'string' },
          category: { type: 'string' },
          summary: { type: 'string' },
          significance: { type: 'string' },
          lat: { type: 'number' },
          lng: { type: 'number' },
          image: { type: 'string' },
          attribution: { type: 'string' },
          gallery: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                url: { type: 'string' },
                credit: { type: 'string' },
                page: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: { 200: { description: 'Service status and timestamp' } },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a tourist account',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Registered' }, 409: { description: 'Duplicate email' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Sign in',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Current user profile',
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/destinations': {
      get: {
        summary: 'List published destinations',
        tags: ['Destinations'],
        parameters: [
          { name: 'region', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'lang', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Destinations array or paginated object' } },
      },
    },
    '/destinations/{id}': {
      get: {
        summary: 'Get destination details',
        tags: ['Destinations'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Destination details' }, 404: { description: 'Not found' } },
      },
    },
    '/destinations/{id}/timeline': {
      get: {
        summary: 'Get historical timeline for destination',
        tags: ['Destinations'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Timeline events' } },
      },
    },
    '/destinations/{id}/ar': {
      get: {
        summary: 'Get published AR content for destination',
        tags: ['Destinations'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'AR content items' } },
      },
    },
    '/destinations/{id}/media': {
      get: {
        summary: 'Get media for destination',
        tags: ['Destinations'],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'type', in: 'query', schema: { type: 'string' } },
          { name: 'lang', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Media items' } },
      },
    },
    '/routes': {
      get: { summary: 'List published heritage routes', tags: ['Routes'], responses: { 200: { description: 'Routes' } } },
    },
    '/routes/{id}': {
      get: {
        summary: 'Get single route with ordered stops',
        tags: ['Routes'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Route' }, 404: { description: 'Not found' } },
      },
    },
    '/languages': {
      get: { summary: 'List enabled languages', tags: ['Localization'], responses: { 200: { description: 'Languages' } } },
    },
    '/translations': {
      get: { summary: 'Query translations', tags: ['Localization'], responses: { 200: { description: 'Translations' } } },
    },
    '/profile': {
      get: { summary: 'Get authenticated profile', tags: ['Profile'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Profile' } } },
      patch: { summary: 'Update profile', tags: ['Profile'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Updated profile' } } },
    },
    '/profile/favourites': {
      get: { summary: 'List favourite destinations', tags: ['Profile'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Favourites' } } },
    },
    '/profile/visited': {
      get: { summary: 'List visited destinations', tags: ['Profile'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Visited' } } },
    },
    '/destinations/{id}/favourite': {
      post: { summary: 'Add favourite', tags: ['Profile'], security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 201: { description: 'Added' } } },
      delete: { summary: 'Remove favourite', tags: ['Profile'], security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Removed' } } },
    },
    '/destinations/{id}/visited': {
      post: { summary: 'Mark visited', tags: ['Profile'], security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 201: { description: 'Added' } } },
      delete: { summary: 'Unmark visited', tags: ['Profile'], security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Removed' } } },
    },
    '/analytics/event': {
      post: { summary: 'Record analytics event', tags: ['Analytics'], responses: { 201: { description: 'Recorded' } } },
    },
    '/admin/destinations': {
      get: { summary: 'Admin list destinations', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'List' }, 403: { description: 'Forbidden' } } },
      post: { summary: 'Admin create destination', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/admin/routes': {
      get: { summary: 'Admin list routes', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'List' } } },
      post: { summary: 'Admin create route', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/admin/timeline': {
      get: { summary: 'Admin list timeline events', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'List' } } },
      post: { summary: 'Admin create timeline event', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/admin/ar-content': {
      get: { summary: 'Admin list AR content', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'List' } } },
      post: { summary: 'Admin create AR content', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/admin/media': {
      get: { summary: 'Admin list media', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'List' } } },
      post: { summary: 'Admin upload media file', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Uploaded' } } },
    },
    '/admin/languages': {
      get: { summary: 'Admin list languages', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'List' } } },
      post: { summary: 'Admin add language', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/admin/translations': {
      get: { summary: 'Admin list translations', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'List' } } },
      post: { summary: 'Admin upsert translation', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Saved' } } },
    },
    '/admin/users': {
      get: { summary: 'Admin read-only users list', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Users' } } },
    },
    '/admin/analytics/summary': {
      get: { summary: 'Analytics summary', tags: ['Admin Analytics'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Summary' } } },
    },
    '/admin/analytics/visitors': {
      get: { summary: 'Daily unique visitors', tags: ['Admin Analytics'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Daily counts' } } },
    },
    '/admin/analytics/top-landmarks': {
      get: { summary: 'Top 10 landmarks by views', tags: ['Admin Analytics'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Top landmarks' } } },
    },
    '/admin/analytics/popular-routes': {
      get: { summary: 'Popular routes by views', tags: ['Admin Analytics'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Popular routes' } } },
    },
    '/admin/analytics/ar': {
      get: { summary: 'AR engagement breakdown', tags: ['Admin Analytics'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'AR stats' } } },
    },
  },
};
