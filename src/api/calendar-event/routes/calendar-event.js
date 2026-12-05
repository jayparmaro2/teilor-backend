'use strict';

/**
 * customer router
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

module.exports = createCoreRouter('api::calendar-event.calendar-event');
