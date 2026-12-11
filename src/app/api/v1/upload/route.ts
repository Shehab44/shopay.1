import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-guard';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_INPUT_BYTES,
  MAX_UPLOAD_REQUEST_BYTES,
  StorageError,
  getActiveStorageProvider,
  hasValidImageMagicBytes,
  uploadOptimizedImage,
} from '@/lib/storage';
import { checkRateLimit, getClientIp, uploadCache } from '@/lib/rateLimit';

type UploadRoutePreset = 'category' | 'banner' | 'social' | 'general';

const ALLOWED_PRESETS: ReadonlySet<UploadRoutePreset> = new Set([
  'category',
  'banner',
  'social',
  'general',
]);

const PRESET_FOLDERS: Record<UploadRoutePreset, string> = {
  category: 'shopay/categories',
  banner: 'shopay/banners',
  social: 'shopay/social',
  general: 'shopay/general',
};

function resolveUploadPreset(rawPreset: unknown): UploadRoutePreset | null {
  if (rawPreset === null || rawPreset === undefined) {
    return 'general';
  }
  if (typeof rawPreset !== 'string') {
    return null;
  }
  const normalized = rawPreset.trim().toLowerCase();
  if (!normalized) {
    return 'general';
  }
  if (ALLOWED_PRESETS.has(normalized as UploadRoutePreset)) {
    return normalized as UploadRoutePreset;
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const authResult = await requireAdmin();
    if (authResult instanceof NextResponse) return authResult;

    const ip = getClientIp(request);
    const rate = checkRateLimit(uploadCache, `upload_${authResult.user.id}_${ip}`, 40);
    if (!rate.success) {
      return NextResponse.json(
        { error: 'تم تجاوز الحد الأقصى لرفع الصور في الدقيقة. يرجى الانتظار قليلاً.' },
        { status: 429 }
      );
    }

    // Reject oversized request payloads BEFORE buffering multipart formData
    const rawContentLength = request.headers.get('content-length');
    if (rawContentLength) {
      const parsedLength = Number(rawContentLength);
      if (Number.isFinite(parsedLength) && parsedLength > MAX_UPLOAD_REQUEST_BYTES) {
        return NextResponse.json(
          { error: 'حجم الطلب يتجاوز الحد الأقصى المسموح (12MB)' },
          { status: 413 }
        );
      }
    }

    // Fail-closed: verify active storage provider credentials before reading file bytes
    getActiveStorageProvider();

    const formData = await request.formData();
    const rawFile = formData.get('file');
    const file = rawFile instanceof File ? rawFile : null;

    if (!file) {
      return NextResponse.json({ error: 'لم يتم العثور على صورة' }, { status: 400 });
    }

    const queryPreset = new URL(request.url).searchParams.get('preset');
    const preset = resolveUploadPreset(formData.get('preset') ?? queryPreset);
    if (!preset) {
      return NextResponse.json(
        { error: 'معامل preset غير صالح. القيم المسموحة: category, banner, social, general' },
        { status: 400 }
      );
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: 'ملف الصورة فارغ' }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_INPUT_BYTES) {
      return NextResponse.json(
        { error: 'حجم الصورة يتجاوز الحد الأقصى المسموح (10MB قبل الضغط)' },
        { status: 413 }
      );
    }

    const declaredMime = (file.type || '').trim().toLowerCase();
    if (declaredMime && !ALLOWED_UPLOAD_MIME_TYPES.has(declaredMime)) {
      return NextResponse.json(
        { error: 'صيغة الملف غير مدعومة. يرجى رفع صورة بصيغة JPEG أو PNG أو WebP' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Strictly verify binary image magic bytes (never allow empty MIME bypass)
    if (!hasValidImageMagicBytes(buffer)) {
      return NextResponse.json(
        { error: 'توقيع الملف غير صالح كصورة. يرجى رفع صورة حقيقية بصيغة JPEG أو PNG أو WebP' },
        { status: 400 }
      );
    }

    const uploadResult = await uploadOptimizedImage({
      buffer,
      folder: PRESET_FOLDERS[preset],
      preset,
      filenameHint: file.name || preset,
    });

    return NextResponse.json({
      success: true,
      url: uploadResult.url,
      bytes: uploadResult.bytes,
      width: uploadResult.width,
      height: uploadResult.height,
    });
  } catch (error: unknown) {
    console.error('Upload image error:', error);

    if (error instanceof StorageError) {
      if (error.statusCode === 400) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'حدث خطأ أثناء رفع الصورة. يرجى المحاولة لاحقاً.' },
          { status: 500 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === 'production'
            ? 'حدث خطأ أثناء رفع الصورة'
            : (error instanceof Error ? error.message : String(error)) ||
              'حدث خطأ أثناء رفع الصورة',
      },
      { status: 500 }
    );
  }
}
