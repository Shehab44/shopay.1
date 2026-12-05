/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { v2 as cloudinary } from 'cloudinary';
import { requireRoles } from '@/lib/auth-guard';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 0. Fail Closed: Check Cloudinary Environment Variables
    if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET || !process.env.CLOUDINARY_CLOUD_NAME) {
      return NextResponse.json(
        { error: 'Server configuration error: Cloudinary keys missing' },
        { status: 500 }
      );
    }

    // 1. Verify Authentication & RBAC (Defense-in-Depth)
    const authResult = await requireRoles(['ADMIN', 'PHOTOGRAPHER']);
    if (authResult instanceof NextResponse) return authResult;

    // 2. Validate Product
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'معرف المنتج غير صحيح' }, { status: 400 });
    }

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    // 3. Extract File from Request
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'لم يتم العثور على صورة' }, { status: 400 });
    }

    // Strict Size Validation (Max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size exceeds 5MB limit' }, { status: 400 });
    }

    // Strict MIME Type Validation
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 4. Convert to Base64 and upload (More reliable than upload_stream to prevent 499 Request Timeout)
    const base64Data = buffer.toString("base64");
    const mimeType = file.type;
    const dataUri = `data:${mimeType};base64,${base64Data}`;

    const uploadResult = await cloudinary.uploader.upload(dataUri, {
      folder: 'shopay/products',
      public_id: `${product.matCode}_${Date.now()}`,
      overwrite: true,
      timeout: 120000 // 120 seconds to prevent hanging
    });

    // 5. Save uploaded image to ProductImage table (Gallery)
    await prisma.productImage.create({
      data: {
        url: uploadResult.secure_url,
        productId: id,
      }
    });

    // 6. Set mainImageUrl if currently empty, and auto-publish ONLY when both conditions are met:
    //    (has image + price > 0) for inactive unpublished products (isActive === false && publishedAt === null)
    const productUpdateData: {
      mainImageUrl?: string;
      isActive?: boolean;
      publishedAt?: Date;
    } = {};

    if (!product.mainImageUrl) {
      productUpdateData.mainImageUrl = uploadResult.secure_url;
    }

    const canAutoPublish =
      product.isActive === false &&
      product.publishedAt === null &&
      product.price > 0;

    if (canAutoPublish) {
      productUpdateData.isActive = true;
      productUpdateData.publishedAt = new Date();
    }

    if (Object.keys(productUpdateData).length > 0) {
      await prisma.product.update({
        where: { id },
        data: productUpdateData,
      });
      revalidatePath('/');
      revalidatePath(`/product/${product.matCode}`);
      revalidatePath('/admin/products');
    }

    return NextResponse.json({ 
      success: true, 
      imageUrl: uploadResult.secure_url,
      autoPublished: canAutoPublish,
      awaitingPricing: product.price <= 0,
    });
    
  } catch (error: any) {
    console.error('Upload image error:', error);

    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'حدث خطأ أثناء رفع الصورة. يرجى المحاولة لاحقاً أو الاتصال بالدعم.' }, { status: 500 });
    }

    return NextResponse.json({ 
      error: (error instanceof Error ? error.message : String(error)) || 'حدث خطأ أثناء رفع الصورة',
      stack: (error instanceof Error ? error.stack : String(error)) 
    }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 0. Fail Closed: Check Cloudinary Environment Variables
    if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET || !process.env.CLOUDINARY_CLOUD_NAME) {
      return NextResponse.json(
        { error: 'Server configuration error: Cloudinary keys missing' },
        { status: 500 }
      );
    }

    // 1. Verify Authentication & RBAC
    const authResult = await requireRoles(['ADMIN', 'PHOTOGRAPHER']);
    if (authResult instanceof NextResponse) return authResult;

    // 2. Validate Product
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'معرف المنتج غير صحيح' }, { status: 400 });
    }

    const body = await request.json();
    const { imageUrl } = body;
    
    if (!imageUrl) {
      return NextResponse.json({ error: 'لم يتم توفير رابط الصورة' }, { status: 400 });
    }

    // 3. Extract Cloudinary public_id from the URL
    // URL looks like: https://res.cloudinary.com/cloud_name/image/upload/v1234567/shopay/products/matCode_timestamp.jpg
    const urlParts = imageUrl.split('/');
    const fileWithExtension = urlParts.pop(); // "matCode_timestamp.jpg"
    const uploadIndex = urlParts.indexOf('upload');
    
    let publicId = '';
    if (uploadIndex !== -1 && fileWithExtension) {
       // Skip the version folder 'v1234567' by taking slice from uploadIndex + 2
       const folderPath = urlParts.slice(uploadIndex + 2).join('/');
       const fileName = fileWithExtension.split('.')[0];
       publicId = folderPath ? `${folderPath}/${fileName}` : fileName;
    }

    // 4. Delete from Cloudinary if publicId was parsed
    if (publicId) {
      await cloudinary.uploader.destroy(publicId);
    }

    // 5. Delete from DB (ProductImage)
    await prisma.productImage.deleteMany({
      where: {
        productId: id,
        url: imageUrl
      }
    });

    // 6. Check if it's the main image, if so set to null or next available
    const product = await prisma.product.findUnique({ 
      where: { id },
      include: { images: { orderBy: { createdAt: 'asc' } } }
    });
    
    if (product && product.mainImageUrl === imageUrl) {
      // images array might still contain the deleted image if it's in a transaction or caching, 
      // but we used deleteMany above, so it should be accurate.
      const nextMainImage = product.images.length > 0 ? product.images[0].url : null;
      await prisma.product.update({
        where: { id },
        data: { mainImageUrl: nextMainImage }
      });
    }

    return NextResponse.json({ success: true, message: 'تم حذف الصورة بنجاح' });
  } catch (error: any) {
    console.error('Delete image error:', error);
    return NextResponse.json({ 
      error: 'حدث خطأ أثناء حذف الصورة',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

