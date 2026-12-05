import SplashScreen from "@/components/layout/SplashScreen";
import Header from "@/components/layout/Header";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { StoreSettingsProvider } from "@/components/providers/StoreSettingsProvider";
import { getPublicStoreSettings } from "@/lib/store-settings";

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getPublicStoreSettings();

  return (
    <StoreSettingsProvider settings={settings}>
      <SplashScreen>
        {settings.announcementText && (
          <div className="w-full bg-[#1C1917] text-[#FAF7F2] text-xs sm:text-sm font-semibold py-2 px-4 text-center border-b border-[#5C4033]/40">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#B87333] ml-2 align-middle" />
            {settings.announcementText}
          </div>
        )}
        <Header />
        <Navbar />
        <main className="flex-grow flex flex-col">
          {children}
        </main>
        <Footer settings={settings} />
      </SplashScreen>
    </StoreSettingsProvider>
  );
}
