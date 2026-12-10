import SplashScreen from "@/components/layout/SplashScreen";
import Header from "@/components/layout/Header";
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
        <Header settings={settings} />
        <main className="relative z-0 flex-grow flex flex-col">
          {children}
        </main>
        <Footer settings={settings} />
      </SplashScreen>
    </StoreSettingsProvider>
  );
}
