import AccountSidebar from "@/components/account/AccountSidebar";
import { requireCustomerPage } from "@/lib/customer-auth";

export const metadata = {
  title: "حسابي | متجر النور (ALNOOR STORE)",
};

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const customer = await requireCustomerPage();

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
          حسابي
        </h1>
        <p className="text-xs sm:text-sm text-[#57534E] mt-1">
          إدارة طلباتك، عناوين التوصيل المحفوظة، وإعدادات حسابك الشخصي في ALNOOR STORE.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-6 lg:gap-8">
        <AccountSidebar
          user={{
            name: customer.fullName,
            phone: customer.phone,
            email: customer.email,
          }}
        />

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
