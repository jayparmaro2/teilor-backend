'use strict';

/**
 * Adds Chrome Private Network Access header when a public HTTPS origin
 * (e.g. Vercel deployment) sends a preflight request to a local Strapi server.
 */
module.exports = () => {
  return async (ctx, next) => {
    ctx.vary('Access-Control-Request-Private-Network');
    await next();

    if (
      ctx.get('Access-Control-Request-Private-Network') === 'true' &&
      ctx.response.get('Access-Control-Allow-Origin')
    ) {
      ctx.set('Access-Control-Allow-Private-Network', 'true');
    }
  };
};
