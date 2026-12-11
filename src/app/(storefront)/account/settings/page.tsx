import { requireCustomerPage } from "@/lib/customer-auth";
import AccountSettingsClient from "./AccountSettingsClient";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const customer = await requireCustomerPage();

  return (
    <AccountSettingsClient
      initialUser={{
        id: customer.id,
        name: customer.fullName,
        phone: customer.phone,
        email: customer.email,
      }}
    />
  );
}
