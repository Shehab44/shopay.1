import prisma from '@/lib/db';
import { requireAdminPageAccess } from '@/lib/auth-guard';
import SocialClient, { type AdminSocialPostItem } from './SocialClient';

export const dynamic = 'force-dynamic';

export default async function AdminSocialPage() {
  await requireAdminPageAccess(['ADMIN']);

  const posts = await prisma.socialPost.findMany({
    orderBy: [{ displayOrder: 'asc' }, { id: 'desc' }],
  });

  const serialized: AdminSocialPostItem[] = posts.map((p) => ({
    id: p.id,
    imageUrl: p.imageUrl,
    postUrl: p.postUrl,
    handle: p.handle,
    caption: p.caption,
    isActive: p.isActive,
    displayOrder: p.displayOrder,
    createdAt: p.createdAt.toISOString(),
  }));

  return <SocialClient initialPosts={serialized} />;
}
