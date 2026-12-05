'use strict';

const path = require('path');

/**
 * Checks if a file is an Atelier Setting logo
 */
const isAtelierLogo = (file) => {
  if (!file) return false;

  // 1. Check if relation points to atelier-setting or field is 'logo'
  if (Array.isArray(file.related)) {
    const isLinkedToAtelier = file.related.some(
      (r) =>
        r.__type === 'api::atelier-setting.atelier-setting' ||
        r.__pivot?.field === 'logo'
    );
    if (isLinkedToAtelier) return true;
  }

  // 2. Check if file path or name explicitly designates logo
  const filename = (file.name || '').toLowerCase();
  const caption = (file.caption || '').toLowerCase();
  const filePath = (file.path || '').toLowerCase();

  if (filePath.includes('logo') || caption.includes('logo') || filename.startsWith('logo-')) {
    return true;
  }

  return false;
};

module.exports = {
  init(providerOptions = {}) {
    const localProviderMod = require('@strapi/provider-upload-local');
    const s3ProviderMod = require('@strapi/provider-upload-aws-s3');

    // Initialize local provider for logo & fallback
    const localProvider = localProviderMod.init(providerOptions.local || {});

    // Check if S3 / R2 credentials exist
    const hasS3Config = Boolean(
      providerOptions.s3?.s3Options?.credentials?.accessKeyId &&
      providerOptions.s3?.s3Options?.credentials?.secretAccessKey &&
      providerOptions.s3?.s3Options?.params?.Bucket
    );

    let s3Provider = null;
    if (hasS3Config) {
      try {
        s3Provider = s3ProviderMod.init(providerOptions.s3);
      } catch (err) {
        strapi.log.error('Failed to initialize Cloudflare R2 provider:', err);
      }
    }

    return {
      checkFileSize(file, options) {
        if (s3Provider && !isAtelierLogo(file)) {
          return s3Provider.checkFileSize?.(file, options) ?? localProvider.checkFileSize(file, options);
        }
        return localProvider.checkFileSize(file, options);
      },

      async uploadStream(file, customParams = {}) {
        return this.upload(file, customParams);
      },

      async upload(file, customParams = {}) {
        // CASE 1: Atelier Setting Logo -> Store LOCALLY (do not upload to R2)
        if (isAtelierLogo(file)) {
          file.provider = 'local';
          strapi.log.info(`[Upload Provider] Storing logo "${file.name}" locally in public/uploads/`);
          if (typeof localProvider.uploadStream === 'function' && file.stream) {
            return localProvider.uploadStream(file, customParams);
          }
          return localProvider.upload(file, customParams);
        }

        // CASE 2: Order Reference / Cloth Samples -> Store in Cloudflare R2 in clothes-sample/
        if (s3Provider) {
          // Force folder path inside bucket to 'clothes-sample'
          if (!file.path || file.path === '/') {
            file.path = 'clothes-sample';
          } else if (!file.path.startsWith('clothes-sample')) {
            file.path = `clothes-sample/${file.path.replace(/^\/+/, '')}`;
          }

          file.provider = 'aws-s3';
          strapi.log.info(`[Upload Provider] Storing image "${file.name}" in Cloudflare R2 under ${file.path}/`);

          if (typeof s3Provider.uploadStream === 'function' && file.stream) {
            return s3Provider.uploadStream(file, customParams);
          }
          return s3Provider.upload(file, customParams);
        }

        // Fallback: If S3 is not yet configured, store locally so app never crashes
        file.provider = 'local';
        if (typeof localProvider.uploadStream === 'function' && file.stream) {
          return localProvider.uploadStream(file, customParams);
        }
        return localProvider.upload(file, customParams);
      },

      async delete(file, customParams = {}) {
        const url = file.url || '';
        const isLocal = file.provider === 'local' || url.startsWith('/uploads/');

        if (isLocal) {
          return localProvider.delete(file, customParams);
        }

        if (s3Provider) {
          try {
            return await s3Provider.delete(file, customParams);
          } catch (err) {
            strapi.log.warn(`S3 delete failed for ${file.name}, trying local delete: ${err.message}`);
            return localProvider.delete(file, customParams);
          }
        }

        return localProvider.delete(file, customParams);
      },

      async replace(file, customParams = {}) {
        await this.delete(file, customParams);
        return this.upload(file, customParams);
      },

      async replaceStream(file, customParams = {}) {
        await this.delete(file, customParams);
        return this.uploadStream(file, customParams);
      },
    };
  },
};

