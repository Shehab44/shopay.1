import SplashScreen from "@/components/layout/SplashScreen";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { StoreSettingsProvider } from "@/components/providers/StoreSettingsProvider";
import { QuickViewProvider } from "@/components/providers/QuickViewProvider";
import { getPublicStoreSettings } from "@/lib/store-settings";

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getPublicStoreSettings();

  return (
    <StoreSettingsProvider settings={settings}>
      <QuickViewProvider>
        <SplashScreen>
          <Header settings={settings} />
          <main className="relative z-0 flex-grow flex flex-col">
            {children}
          </main>
          <Footer settings={settings} />
        </SplashScreen>
      </QuickViewProvider>
    </StoreSettingsProvider>
  );
}
