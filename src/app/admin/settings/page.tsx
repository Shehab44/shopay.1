import { redirect } from 'next/navigation';
import { getCurrentStaffUser } from '@/lib/auth-guard';
import { getStoreSettings } from '@/lib/store-settings';
import SettingsClient from './SettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const currentUser = await getCurrentStaffUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/admin');
  }

  const settings = await getStoreSettings();
  return <SettingsClient initialSettings={settings} />;
}
