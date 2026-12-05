module.exports = [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': [
            "'self'",
            'data:',
            'blob:',
            'market-assets.strapi.io',
            '*.r2.cloudflarestorage.com',
            '*.r2.dev',
          ],
          'media-src': [
            "'self'",
            'data:',
            'blob:',
            'market-assets.strapi.io',
            '*.r2.cloudflarestorage.com',
            '*.r2.dev',
          ],
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  'global::private-network-access',
  {
    name: 'strapi::cors',
    config: {
      origin: [
        'https://tailorfitcouture.vercel.app',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:1337',
        'http://127.0.0.1:1337',
      ],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
      headers: [
        'Content-Type',
        'Authorization',
        'Origin',
        'Accept',
        'Access-Control-Request-Private-Network',
      ],
      maxAge: 600,
      keepHeadersOnError: true,
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];
