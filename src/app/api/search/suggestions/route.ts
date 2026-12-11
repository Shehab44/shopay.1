import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';
import {
  PRODUCT_IN_STOCK_WHERE,
  PRODUCT_OUT_OF_STOCK_VISIBLE_WHERE,
} from '@/lib/storefront-stock';
import {
  checkRateLimit,
  getClientIp,
  searchSuggestionsCache,
} from '@/lib/rateLimit';

const MAX_SUGGESTION_QUERY_LEN = 80;
const MAX_SUGGESTION_WORDS = 6;

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(searchSuggestionsCache, `suggest_${ip}`, 60);
  if (!rate.success) {
    return NextResponse.json(
      { products: [], error: 'طلبات بحث كثيرة جداً. يرجى الانتظار قليلاً.' },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query || query.trim().length === 0) {
    return NextResponse.json({ products: [] });
  }

  const q = query.trim().slice(0, MAX_SUGGESTION_QUERY_LEN);
  const words = q
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, MAX_SUGGESTION_WORDS);

  try {
    const searchConditions: Prisma.ProductWhereInput[] = words.map(word => ({
      OR: [
        { nameAr: { contains: word } },
        { matCode: { contains: word } },
        { description: { contains: word } }
      ]
    }));

    const baseAnd: Prisma.ProductWhereInput[] = [
      { isActive: true },
      { price: { gt: 0 } },
      ...searchConditions,
    ];

    const selectFields = {
      id: true,
      nameAr: true,
      matCode: true,
      price: true,
      mainImageUrl: true,
      stockQuantity: true,
      allowOutOfStockOrder: true,
    };

    // Prioritize in-stock items first, then fill up to 5 with pictured out-of-stock items
    const inStock = await prisma.product.findMany({
      where: { AND: [...baseAnd, PRODUCT_IN_STOCK_WHERE] },
      select: selectFields,
      take: 5,
      orderBy: { id: 'desc' },
    });

    if (inStock.length >= 5) {
      return NextResponse.json({ products: inStock });
    }

    const oos = await prisma.product.findMany({
      where: { AND: [...baseAnd, PRODUCT_OUT_OF_STOCK_VISIBLE_WHERE] },
      select: selectFields,
      take: 5 - inStock.length,
      orderBy: { id: 'desc' },
    });

    return NextResponse.json({ products: [...inStock, ...oos] });
  } catch (error) {
    console.error('Search suggestions error:', error);
    return NextResponse.json({ products: [] }, { status: 500 });
  }
}
