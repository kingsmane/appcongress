import crypto from 'crypto';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

function getS3Config() {
  const bucket = (process.env.S3_BUCKET || '').trim();
  const accessKeyId = (process.env.S3_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.S3_SECRET_ACCESS_KEY || '').trim();
  const endpoint = (process.env.S3_ENDPOINT || '').trim(); // e.g. https://<accountid>.r2.cloudflarestorage.com
  const region = (process.env.S3_REGION || 'auto').trim();

  return {
    enabled: Boolean(bucket && accessKeyId && secretAccessKey),
    bucket,
    accessKeyId,
    secretAccessKey,
    endpoint,
    region,
  };
}

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client {
  if (cachedClient) return cachedClient;
  const cfg = getS3Config();
  cachedClient = new S3Client({
    region: cfg.region,
    ...(cfg.endpoint ? { endpoint: cfg.endpoint, forcePathStyle: true } : {}),
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
  return cachedClient;
}

export function isObjectStorageEnabled(): boolean {
  return getS3Config().enabled;
}

export async function createAbstractUploadPresignedUrl(params: {
  fileName: string;
  contentType: string;
}): Promise<{ uploadUrl: string; storageKey: string; expiresInSeconds: number }> {
  const cfg = getS3Config();
  if (!cfg.enabled) {
    throw new Error('Object storage (S3/R2) is not configured.');
  }

  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageKey = `abstracts/${new Date().getUTCFullYear()}/${crypto.randomUUID()}-${safeName}`;
  const expiresInSeconds = 300; // 5 minutes

  const command = new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: storageKey,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, { expiresIn: expiresInSeconds });
  return { uploadUrl, storageKey, expiresInSeconds };
}

export async function createAbstractDownloadPresignedUrl(params: {
  storageKey: string;
  downloadFileName: string;
}): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
  const cfg = getS3Config();
  if (!cfg.enabled) {
    throw new Error('Object storage (S3/R2) is not configured.');
  }

  const expiresInSeconds = 900; // 15 minutes (per PRD)
  const safeName = params.downloadFileName.replace(/[^a-zA-Z0-9._-]/g, '_');

  const command = new GetObjectCommand({
    Bucket: cfg.bucket,
    Key: params.storageKey,
    ResponseContentDisposition: `attachment; filename="${safeName}"`,
  });

  const downloadUrl = await getSignedUrl(getS3Client(), command, { expiresIn: expiresInSeconds });
  return { downloadUrl, expiresInSeconds };
}

/**
 * Reads the first 16 bytes directly from S3/R2 (Range: bytes=0-15) to verify true binary magic bytes
 * server-side instead of trusting client-reported file headers.
 */
export async function verifyStoredObjectMagicBytes(params: {
  storageKey: string;
  ext: 'pdf' | 'docx';
}): Promise<{ valid: boolean; detectedHex?: string }> {
  const cfg = getS3Config();
  if (!cfg.enabled) {
    return { valid: true };
  }

  const command = new GetObjectCommand({
    Bucket: cfg.bucket,
    Key: params.storageKey,
    Range: 'bytes=0-15',
  });

  const resp = await getS3Client().send(command);
  if (!resp.Body) {
    return { valid: false };
  }

  const bytes = await resp.Body.transformToByteArray();
  const hex = Buffer.from(bytes).toString('hex').toUpperCase();
  const valid =
    (params.ext === 'pdf' && hex.startsWith('25504446')) ||
    (params.ext === 'docx' && hex.startsWith('504B0304'));

  return { valid, detectedHex: hex.slice(0, 16) };
}
