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
          <div className="w-full bg-shopay-black text-amber-400 text-xs sm:text-sm font-bold py-2 px-4 text-center">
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
