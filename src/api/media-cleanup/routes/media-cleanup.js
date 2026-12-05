'use strict';

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/media-cleanup/old-files',
      handler: 'media-cleanup.getOldFiles',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/media-cleanup/delete-files',
      handler: 'media-cleanup.deleteFiles',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
