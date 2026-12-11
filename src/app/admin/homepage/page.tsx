import prisma from '@/lib/db';
import { requireAdminPageAccess } from '@/lib/auth-guard';
import { isHomeSectionType, parseHomeSectionConfig } from '@/lib/home-sections';
import HomepageClient, {
  type AdminHomeSectionItem,
  type HomepageCategoryOption,
} from './HomepageClient';

export const dynamic = 'force-dynamic';

export default async function AdminHomepagePage() {
  await requireAdminPageAccess(['ADMIN']);

  const [sections, categories] = await Promise.all([
    prisma.homeSection.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    }),
    prisma.category.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        codePrefix: true,
        nameAr: true,
        isActive: true,
        parentId: true,
      },
    }),
  ]);

  const serializedSections: AdminHomeSectionItem[] = sections
    .filter((s) => isHomeSectionType(s.type))
    .map((s) => ({
      id: s.id,
      type: s.type as AdminHomeSectionItem['type'],
      titleAr: s.titleAr,
      subtitleAr: s.subtitleAr,
      isActive: s.isActive,
      displayOrder: s.displayOrder,
      config: parseHomeSectionConfig(s.configJson),
      updatedAt: s.updatedAt.toISOString(),
    }));

  const categoryOptions: HomepageCategoryOption[] = categories;

  return (
    <HomepageClient
      initialSections={serializedSections}
      categories={categoryOptions}
    />
  );
}
