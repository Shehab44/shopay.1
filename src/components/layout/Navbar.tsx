import Link from 'next/link';
import prisma from '@/lib/db';
import { Menu } from 'lucide-react';

export default async function Navbar() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' }
  });

  return (
    <nav className="w-full bg-shopay-purple text-white shadow-md relative z-30">
      <div className="container mx-auto px-4 flex items-stretch">
        <Link href="/category/all" className="flex items-center gap-2 bg-black/10 hover:bg-black/20 px-6 py-3 font-bold transition-colors border-l border-white/10 shrink-0">
          <Menu className="w-5 h-5" />
          الكل
        </Link>
        <ul className="flex items-center flex-wrap px-4 py-3 gap-x-6 gap-y-2 flex-1">
          {categories.map((category) => (
            <li key={category.id} className="flex-shrink-0">
              <Link 
                href={`/category/${category.codePrefix}`} 
                className="text-white hover:text-amber-400 font-bold text-sm transition-colors"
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
