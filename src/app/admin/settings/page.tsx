import { requireAdminPageAccess } from '@/lib/auth-guard';
import { getStoreSettings } from '@/lib/store-settings';
import SettingsClient from './SettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdminPageAccess(['ADMIN']);

  const settings = await getStoreSettings();
  return <SettingsClient initialSettings={settings} />;
}
