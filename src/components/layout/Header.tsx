import Link from 'next/link';
import { User, Heart, Truck } from 'lucide-react';
import MobileMenu from './MobileMenu';
import prisma from '@/lib/db';
import CartIcon from './CartIcon';
import SearchBar from './SearchBar';

export default async function Header() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#EAE4DC] relative">
      <div className="container mx-auto px-4 py-3.5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-4 lg:gap-8">
          {/* Al-Noor Brand Logo */}
          <div className="flex items-center gap-3.5 shrink-0">
            <MobileMenu categories={categories} />
            <Link href="/" className="flex flex-col items-start justify-center group">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#5C4033] tracking-tight leading-none group-hover:text-[#463026] transition-colors">
                شركة النور
              </span>
              <span
                className="text-[10px] font-bold text-[#B87333] tracking-[0.22em] uppercase mt-1 leading-none"
                dir="ltr"
              >
                AL-NOOR
              </span>
            </Link>
          </div>

          {/* Search Bar - Center */}
          <div className="hidden lg:block flex-1 max-w-2xl">
            <SearchBar />
          </div>

          {/* Actions - Left */}
          <div className="flex items-center gap-4 sm:gap-5 shrink-0">
            <Link
              href="/track-order"
              className="hidden md:flex items-center gap-1.5 text-[#1C1917] hover:text-[#5C4033] transition-colors font-bold text-sm"
            >
              <Truck className="w-5 h-5 text-[#5C4033]" />
              <span>تتبع طلبك</span>
            </Link>

            <div className="w-px h-5 bg-[#EAE4DC] hidden md:block"></div>

            <Link
              href="/account"
              className="flex items-center gap-2 text-[#1C1917] hover:text-[#5C4033] transition-colors font-bold text-sm"
            >
              <User className="w-5 h-5" />
              <span className="hidden sm:inline">حسابي</span>
            </Link>

            <div className="w-px h-5 bg-[#EAE4DC] hidden sm:block"></div>

            <Link
              href="/account/wishlist"
              className="hidden sm:flex text-[#1C1917] hover:text-[#5C4033] transition-colors"
              aria-label="المفضلة"
            >
              <Heart className="w-5 h-5" />
            </Link>

            <CartIcon />
          </div>
        </div>

        {/* Mobile Search */}
        <div className="lg:hidden w-full">
          <SearchBar />
        </div>
      </div>
    </header>
  );
}
