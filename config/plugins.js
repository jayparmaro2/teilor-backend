const path = require('path');

const allowedMediaTypes = [
  'image/*',
  'video/*',
  'audio/*',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.*',
  'text/plain',
  'text/csv',
];

const deniedTypes = [
  'image/svg+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-dosexec',
  'application/x-sh',
  'text/x-shellscript',
  'application/x-mach-binary',
];

module.exports = ({ env }) => {
  const r2Bucket = env('CF_BUCKET_NAME');
  const r2AccountId = env('CF_ACCOUNT_ID');
  const r2AccessKey = env('CF_ACCESS_KEY_ID');
  const r2SecretKey = env('CF_SECRET_ACCESS_KEY');
  const r2PublicUrl = env('CF_PUBLIC_URL');

  return {
    'users-permissions': {
      config: {
        jwtManagement: 'refresh',
        sessions: {
          httpOnly: true,
        },
      },
    },
    upload: {
      config: {
        // Hybrid Provider: Logo stays Local, Orders/Clothes go to Cloudflare R2
        provider: path.resolve(__dirname, '../src/providers/strapi-provider-upload-hybrid'),
        providerOptions: {
          local: {},
          s3: {
            baseUrl: r2PublicUrl || undefined,
            s3Options: {
              credentials: {
                accessKeyId: r2AccessKey,
                secretAccessKey: r2SecretKey,
              },
              region: 'auto',
              endpoint: r2AccountId ? `https://${r2AccountId}.r2.cloudflarestorage.com` : undefined,
              params: {
                Bucket: r2Bucket,
              },
            },
          },
        },
        security: {
          allowedTypes: allowedMediaTypes,
          deniedTypes,
        },
      },
    },
  };
};
