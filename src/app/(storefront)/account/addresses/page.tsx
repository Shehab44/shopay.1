import prisma from "@/lib/db";
import { requireCustomerPage } from "@/lib/customer-auth";
import AddressesClient from "./AddressesClient";

export const dynamic = "force-dynamic";

export default async function AccountAddressesPage() {
  const customer = await requireCustomerPage();

  const addresses = await prisma.address.findMany({
    where: { userId: customer.id },
    orderBy: [{ isDefault: "desc" }, { id: "desc" }],
    select: {
      id: true,
      label: true,
      city: true,
      area: true,
      fullAddress: true,
      isDefault: true,
    },
  });

  return <AddressesClient initialAddresses={addresses} />;
}
