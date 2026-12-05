import Link from 'next/link';
import prisma from '@/lib/db';
import { Menu } from 'lucide-react';

export default async function Navbar() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  return (
    <nav className="w-full bg-[#5C4033] text-white relative z-30 border-b border-[#463026]">
      <div className="container mx-auto px-4 flex items-stretch">
        <Link
          href="/category/all"
          className="flex items-center gap-2 bg-[#463026] hover:bg-[#1C1917] px-5 py-3 font-bold text-sm transition-colors border-l border-white/15 shrink-0"
        >
          <Menu className="w-4 h-4 text-[#B87333]" />
          الكل
        </Link>
        <ul className="flex items-center flex-wrap px-4 py-3 gap-x-6 gap-y-2 flex-1">
          {categories.map((category) => (
            <li key={category.id} className="flex-shrink-0">
              <Link
                href={`/category/${category.codePrefix}`}
                className="text-white/95 hover:text-[#FAF7F2] hover:underline underline-offset-4 decoration-[#B87333] font-semibold text-sm transition-colors"
              >
                {category.nameAr}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
