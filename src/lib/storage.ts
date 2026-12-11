import crypto from 'crypto';
import sharp, { type Metadata, type ResizeOptions } from 'sharp';
import { v2 as cloudinary } from 'cloudinary';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

export type StorageProvider = 'cloudinary' | 'r2';
export type ImagePreset = 'product' | 'category' | 'banner' | 'social' | 'general';
export type StorageErrorCode = 'CONFIG_ERROR' | 'INVALID_IMAGE' | 'UPLOAD_FAILED';

export const MAX_UPLOAD_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB before compression
export const MAX_UPLOAD_REQUEST_BYTES = 12 * 1024 * 1024; // 12 MB multipart envelope ceiling
export const MAX_IMAGE_INPUT_PIXELS = 40_000_000; // ~6324x6324 max pixels (anti-decompression-bomb)

/**
 * Verifies raw binary magic bytes for supported image formats (JPEG, PNG, WebP, GIF, AVIF/HEIF)
 * before decoding with sharp so mismatched/empty MIME headers cannot slip through.
 */
export function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }
  // GIF: GIF87a or GIF89a
  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') return true;
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  // AVIF / HEIF (ISO BMFF): ....ftyp(avif|avis|heic|heix|mif1)
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (['avif', 'avis', 'heic', 'heix', 'mif1', 'msf1'].includes(brand)) {
      return true;
    }
  }
  return false;
}

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

export interface UploadOptimizedImageInput {
  buffer: Buffer;
  folder: string;
  preset?: ImagePreset;
  filenameHint?: string;
}

export interface UploadOptimizedImageResult {
  url: string;
  bytes: number;
  width: number;
  height: number;
}

export interface OptimizedImageBufferResult {
  buffer: Buffer;
  bytes: number;
  width: number;
  height: number;
}

export class StorageError extends Error {
  public readonly code: StorageErrorCode;
  public readonly statusCode: number;

  constructor(code: StorageErrorCode, message: string, statusCode?: number) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.statusCode = statusCode ?? (code === 'INVALID_IMAGE' ? 400 : 500);
  }
}

interface PresetConfig {
  width: number;
  height?: number;
  quality: number;
}

const PRESET_CONFIGS: Record<ImagePreset, PresetConfig> = {
  product: { width: 1200, height: 1200, quality: 82 },
  category: { width: 400, height: 400, quality: 80 },
  banner: { width: 1600, quality: 82 },
  social: { width: 1080, height: 1080, quality: 82 },
  general: { width: 1200, height: 1200, quality: 80 },
};

const SUPPORTED_SHARP_FORMATS = new Set([
  'jpeg',
  'png',
  'webp',
  'avif',
  'gif',
  'tiff',
  'heif',
]);

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
}

let cachedCloudinarySignature: string | null = null;
let cachedR2Client: { signature: string; client: S3Client } | null = null;

function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret };
}

function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicUrl) {
    return null;
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl: publicUrl.replace(/\/+$/, ''),
  };
}

function ensureCloudinaryConfigured(config: CloudinaryConfig): void {
  const signature = `${config.cloudName}:${config.apiKey}:${config.apiSecret}`;
  if (cachedCloudinarySignature === signature) return;

  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
  cachedCloudinarySignature = signature;
}

function getR2Client(config: R2Config): S3Client {
  const signature = `${config.accountId}:${config.accessKeyId}:${config.secretAccessKey}`;
  if (cachedR2Client && cachedR2Client.signature === signature) {
    return cachedR2Client.client;
  }

  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  cachedR2Client = { signature, client };
  return client;
}

/**
 * Resolves the active storage provider using STORAGE_PROVIDER:
 * - Explicit "cloudinary" or "r2" (fail-closed if credentials are missing)
 * - Unset: defaults to "cloudinary" whenever Cloudinary credentials exist,
 *   otherwise falls back to "r2" if fully configured.
 */
export function getActiveStorageProvider(): StorageProvider {
  const rawProvider = process.env.STORAGE_PROVIDER?.trim().toLowerCase();

  if (rawProvider) {
    if (rawProvider === 'cloudinary') {
      if (!getCloudinaryConfig()) {
        throw new StorageError(
          'CONFIG_ERROR',
          'Server configuration error: Cloudinary keys (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are missing.'
        );
      }
      return 'cloudinary';
    }

    if (rawProvider === 'r2') {
      if (!getR2Config()) {
        throw new StorageError(
          'CONFIG_ERROR',
          'Server configuration error: Cloudflare R2 keys (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL) are missing.'
        );
      }
      return 'r2';
    }

    throw new StorageError(
      'CONFIG_ERROR',
      `Server configuration error: Unsupported STORAGE_PROVIDER "${rawProvider}". Expected "cloudinary" or "r2".`
    );
  }

  if (getCloudinaryConfig()) {
    return 'cloudinary';
  }

  if (getR2Config()) {
    return 'r2';
  }

  throw new StorageError(
    'CONFIG_ERROR',
    'Server configuration error: Storage provider credentials are missing.'
  );
}

function normalizeFolder(folder: string): string {
  const cleaned = folder
    .replace(/\\/g, '/')
    .split('/')
    .map((segment) => segment.trim().replace(/[^a-zA-Z0-9_-]/g, ''))
    .filter((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
    .join('/');

  return cleaned || 'shopay/general';
}

function buildObjectBaseName(filenameHint?: string): string {
  const safeHint = (filenameHint || 'img')
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);

  const prefix = safeHint || 'img';
  const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  return `${prefix}_${uniqueSuffix}`;
}

/**
 * Validates image integrity via sharp(buffer).metadata(), applies EXIF
 * auto-orientation (.rotate()), strips heavy metadata, resizes according to
 * preset, and encodes as WebP.
 */
export async function optimizeImageBuffer(
  buffer: Buffer,
  preset: ImagePreset = 'general'
): Promise<OptimizedImageBufferResult> {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new StorageError('INVALID_IMAGE', 'ملف الصورة فارغ أو غير صالح', 400);
  }

  if (!hasValidImageMagicBytes(buffer)) {
    throw new StorageError(
      'INVALID_IMAGE',
      'صيغة الملف غير مدعومة كصورة صالحة. يرجى رفع صورة بصيغة JPEG أو PNG أو WebP.',
      400
    );
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(buffer, {
      failOn: 'truncated',
      limitInputPixels: MAX_IMAGE_INPUT_PIXELS,
    }).metadata();
  } catch {
    throw new StorageError(
      'INVALID_IMAGE',
      'ملف الصورة تالف أو يتجاوز الأبعاد المسموحة. يرجى رفع صورة صالحة بصيغة JPEG أو PNG أو WebP.',
      400
    );
  }

  if (
    !metadata.format ||
    !SUPPORTED_SHARP_FORMATS.has(metadata.format) ||
    !metadata.width ||
    !metadata.height ||
    metadata.width <= 0 ||
    metadata.height <= 0
  ) {
    throw new StorageError(
      'INVALID_IMAGE',
      'صيغة الملف غير مدعومة كصورة صالحة. يرجى رفع صورة بصيغة JPEG أو PNG أو WebP.',
      400
    );
  }

  const presetConfig = PRESET_CONFIGS[preset] ?? PRESET_CONFIGS.general;
  const resizeOptions: ResizeOptions = {
    width: presetConfig.width,
    ...(presetConfig.height !== undefined ? { height: presetConfig.height } : {}),
    fit: 'inside',
    withoutEnlargement: true,
  };

  try {
    // .rotate() corrects EXIF phone orientation automatically;
    // omitting .withMetadata() strips heavy EXIF/IPTC/XMP metadata from the output.
    const { data, info } = await sharp(buffer, {
      failOn: 'truncated',
      limitInputPixels: MAX_IMAGE_INPUT_PIXELS,
      sequentialRead: true,
    })
      .rotate()
      .resize(resizeOptions)
      .webp({ quality: presetConfig.quality })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      bytes: info.size,
      width: info.width,
      height: info.height,
    };
  } catch {
    throw new StorageError(
      'INVALID_IMAGE',
      'تعذّرت معالجة الصورة؛ قد يكون الملف تالفاً أو غير مكتمل.',
      400
    );
  }
}

/**
 * Validates, optimizes (EXIF rotate + metadata strip + preset resize + WebP),
 * and uploads an image to the active storage provider (Cloudinary or Cloudflare R2).
 */
export async function uploadOptimizedImage({
  buffer,
  folder,
  preset = 'general',
  filenameHint,
}: UploadOptimizedImageInput): Promise<UploadOptimizedImageResult> {
  const provider = getActiveStorageProvider();
  const optimized = await optimizeImageBuffer(buffer, preset);
  const normalizedFolder = normalizeFolder(folder);
  const baseName = buildObjectBaseName(filenameHint);

  if (provider === 'r2') {
    const r2Config = getR2Config();
    if (!r2Config) {
      throw new StorageError(
        'CONFIG_ERROR',
        'Server configuration error: Cloudflare R2 credentials are missing.'
      );
    }

    const objectKey = `${normalizedFolder}/${baseName}.webp`;

    try {
      const client = getR2Client(r2Config);
      await client.send(
        new PutObjectCommand({
          Bucket: r2Config.bucketName,
          Key: objectKey,
          Body: optimized.buffer,
          ContentType: 'image/webp',
          CacheControl: 'public, max-age=31536000, immutable',
        })
      );

      return {
        url: `${r2Config.publicUrl}/${objectKey}`,
        bytes: optimized.bytes,
        width: optimized.width,
        height: optimized.height,
      };
    } catch (error: unknown) {
      throw new StorageError(
        'UPLOAD_FAILED',
        `Cloudflare R2 upload failed: ${error instanceof Error ? error.message : String(error)}`,
        500
      );
    }
  }

  // Cloudinary upload
  const cloudinaryConfig = getCloudinaryConfig();
  if (!cloudinaryConfig) {
    throw new StorageError(
      'CONFIG_ERROR',
      'Server configuration error: Cloudinary credentials are missing.'
    );
  }

  ensureCloudinaryConfigured(cloudinaryConfig);

  try {
    const dataUri = `data:image/webp;base64,${optimized.buffer.toString('base64')}`;
    const uploadResult = await cloudinary.uploader.upload(dataUri, {
      folder: normalizedFolder,
      public_id: baseName,
      resource_type: 'image',
      overwrite: true,
      timeout: 120000,
    });

    return {
      url: uploadResult.secure_url,
      bytes: optimized.bytes,
      width: optimized.width,
      height: optimized.height,
    };
  } catch (error: unknown) {
    throw new StorageError(
      'UPLOAD_FAILED',
      `Cloudinary upload failed: ${error instanceof Error ? error.message : String(error)}`,
      500
    );
  }
}

const SINGLE_CLOUDINARY_TRANSFORM_RE =
  /^(?:(?:f|q)_auto(?::[a-z0-9]+)?|(?:w|h|x|y|z|o|r|dpr)_\d+(?:\.\d+)?|c_(?:fill|fit|limit|mfit|lfill|scale|crop|thumb|pad|lpad|mpad|imagga_scale|imagga_crop))$/;

/**
 * Extracts the Cloudinary public_id (including subfolders such as shopay/products/...)
 * from a Cloudinary delivery URL, stripping optional transformations, version segments
 * (e.g. v12345/), and file extension.
 */
export function extractCloudinaryPublicId(imageUrl: string): string | null {
  try {
    const parsed = new URL(imageUrl.trim());
    if (!/^res(-\d+)?\.cloudinary\.com$/i.test(parsed.hostname)) {
      return null;
    }

    const pathSegments = parsed.pathname.split('/').filter(Boolean);
    const uploadIndex = pathSegments.indexOf('upload');
    if (uploadIndex === -1 || uploadIndex + 1 >= pathSegments.length) {
      return null;
    }

    let afterUpload = pathSegments.slice(uploadIndex + 1);

    const versionIndex = afterUpload.findIndex((segment) => /^v\d+$/.test(segment));
    if (versionIndex !== -1) {
      afterUpload = afterUpload.slice(versionIndex + 1);
    } else {
      if (afterUpload[0] && /^s--[A-Za-z0-9_-]+--$/.test(afterUpload[0])) {
        afterUpload = afterUpload.slice(1);
      }

      while (
        afterUpload.length > 1 &&
        (afterUpload[0].includes(',') || SINGLE_CLOUDINARY_TRANSFORM_RE.test(afterUpload[0]))
      ) {
        afterUpload = afterUpload.slice(1);
      }
    }

    if (afterUpload.length === 0) {
      return null;
    }

    const decodedSegments = afterUpload.map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });

    const joined = decodedSegments.join('/');
    const publicId = joined.replace(/\.[^/.]+$/, '').trim();
    return publicId || null;
  } catch {
    return null;
  }
}

/**
 * Extracts the R2 object key from a URL matching R2_PUBLIC_URL.
 */
export function extractR2ObjectKey(
  imageUrl: string,
  publicBaseUrl: string | undefined = process.env.R2_PUBLIC_URL
): string | null {
  try {
    const trimmedBase = publicBaseUrl?.trim();
    if (!trimmedBase) return null;

    const parsedUrl = new URL(imageUrl.trim());
    const parsedBase = new URL(trimmedBase);

    if (parsedUrl.origin.toLowerCase() !== parsedBase.origin.toLowerCase()) {
      return null;
    }

    const basePath = parsedBase.pathname.replace(/\/+$/, '');
    const expectedPrefix = `${basePath}/`;
    if (!parsedUrl.pathname.startsWith(expectedPrefix)) {
      return null;
    }

    const rawKey = parsedUrl.pathname.slice(expectedPrefix.length);
    if (!rawKey) return null;

    const decodedSegments = rawKey
      .split('/')
      .map((segment) => {
        try {
          return decodeURIComponent(segment);
        } catch {
          return segment;
        }
      })
      .filter((segment) => segment.length > 0);

    if (
      decodedSegments.length === 0 ||
      decodedSegments.some((segment) => segment === '.' || segment === '..')
    ) {
      return null;
    }

    return decodedSegments.join('/');
  } catch {
    return null;
  }
}

/**
 * Safely deletes a cloud image by URL from either Cloudflare R2 or Cloudinary.
 * Always executes inside try/catch and never throws if the asset was already
 * deleted, belongs to an external domain, or the remote call fails.
 */
export async function deleteImageByUrl(url: string | null | undefined): Promise<boolean> {
  if (!url || typeof url !== 'string' || url.trim() === '') {
    return false;
  }

  const trimmedUrl = url.trim();

  try {
    const r2Config = getR2Config();
    if (r2Config) {
      const r2Key = extractR2ObjectKey(trimmedUrl, r2Config.publicUrl);
      if (r2Key) {
        const client = getR2Client(r2Config);
        await client.send(
          new DeleteObjectCommand({
            Bucket: r2Config.bucketName,
            Key: r2Key,
          })
        );
        return true;
      }
    }

    const cloudinaryPublicId = extractCloudinaryPublicId(trimmedUrl);
    if (cloudinaryPublicId) {
      const cloudinaryConfig = getCloudinaryConfig();
      if (!cloudinaryConfig) {
        console.warn(
          `[Storage] Skipping Cloudinary delete for "${cloudinaryPublicId}" because Cloudinary credentials are not configured.`
        );
        return false;
      }

      ensureCloudinaryConfigured(cloudinaryConfig);
      const result = await cloudinary.uploader.destroy(cloudinaryPublicId, {
        resource_type: 'image',
        invalidate: true,
      });

      return result?.result === 'ok' || result?.result === 'not found';
    }

    return false;
  } catch (error: unknown) {
    console.error(
      `[Storage] Safe delete failed for URL "${trimmedUrl}":`,
      error instanceof Error ? error.message : String(error)
    );
    return false;
  }
}
