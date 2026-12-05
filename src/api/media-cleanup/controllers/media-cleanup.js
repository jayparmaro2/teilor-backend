'use strict';

module.exports = {
  /**
   * API 1: Fetch records/images older than X months (default 3 months)
   * GET /api/media-cleanup/old-files?months=3
   */
  async getOldFiles(ctx) {
    try {
      // 1. Check months parameter from query, fallback to Storage-Setting table or 3
      let months = parseInt(ctx.query.months, 10);
      if (isNaN(months) || months <= 0) {
        try {
          const setting = await strapi.db.query('api::storage-setting.storage-setting').findOne();
          months = setting?.retentionMonths || 3;
        } catch (e) {
          months = 3;
        }
      }

      // Calculate cutoff date (months ago)
      const cutoffDate = new Date();
      cutoffDate.setMonth(cutoffDate.getMonth() - months);

      // Query files uploaded before cutoffDate
      const files = await strapi.db.query('plugin::upload.file').findMany({
        where: {
          createdAt: {
            $lt: cutoffDate.toISOString(),
          },
        },
        populate: ['related'],
        orderBy: { createdAt: 'desc' },
      });

      const formattedFiles = (files || []).map((f) => ({
        id: f.id,
        documentId: f.documentId,
        name: f.name,
        alternativeText: f.alternativeText,
        caption: f.caption,
        width: f.width,
        height: f.height,
        formats: f.formats,
        hash: f.hash,
        ext: f.ext,
        mime: f.mime,
        sizeKB: f.size,
        url: f.url,
        provider: f.provider,
        createdAt: f.createdAt,
        relatedCount: Array.isArray(f.related) ? f.related.length : 0,
      }));

      const totalSizeKB = formattedFiles.reduce((acc, curr) => acc + (curr.sizeKB || 0), 0);

      ctx.body = {
        data: {
          retentionMonths: months,
          cutoffDate: cutoffDate.toISOString(),
          totalOldFiles: formattedFiles.length,
          totalSizeMB: (totalSizeKB / 1024).toFixed(2),
          files: formattedFiles,
        },
      };
    } catch (err) {
      ctx.throw(500, err);
    }
  },

  /**
   * API 2: Bulk Delete files by IDs from both Cloudflare R2 and Strapi Database
   * POST /api/media-cleanup/delete-files
   * Body: { "fileIds": [1, 2, 3] }
   */
  async deleteFiles(ctx) {
    try {
      const { fileIds } = ctx.request.body || {};

      if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
        return ctx.badRequest('fileIds array is required and must not be empty. Example: { "fileIds": [1, 2] }');
      }

      const uploadService = strapi.plugin('upload').service('upload');
      const deleted = [];
      const failed = [];

      for (const id of fileIds) {
        try {
          // Find file by id or documentId
          let file = await strapi.db.query('plugin::upload.file').findOne({
            where: {
              $or: [
                { id: isNaN(Number(id)) ? -1 : Number(id) },
                { documentId: String(id) }
              ],
            },
          });

          if (file) {
            // Remove physically from R2 / storage AND from DB
            await uploadService.remove(file);
            deleted.push({ id: file.id, documentId: file.documentId, name: file.name });
          } else {
            failed.push({ id, reason: 'File not found in database' });
          }
        } catch (fileErr) {
          failed.push({ id, reason: fileErr.message });
        }
      }

      ctx.body = {
        data: {
          success: true,
          requestedCount: fileIds.length,
          deletedCount: deleted.length,
          failedCount: failed.length,
          deleted,
          failed,
        },
      };
    } catch (err) {
      ctx.throw(500, err);
    }
  },
};
