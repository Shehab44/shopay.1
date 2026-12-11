import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "600", "700", "800"],
});

const DEFAULT_TITLE =
  "متجر النور | ALNOOR STORE — الأدوات المنزلية والمطبخ والهدايا";
const DEFAULT_DESCRIPTION =
  "متجر النور (ALNOOR STORE) للأدوات المنزلية، المطبخ، الديكور، والهدايا بأسعار مفرق واضحة وتوصيل سريع لكافة المناطق اللبنانية والدفع عند الاستلام — عنجر، البقاع.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | متجر النور",
  },
  description: DEFAULT_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "ar_LB",
    siteName: "متجر النور | ALNOOR STORE",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full font-sans text-[#1C1917] bg-white flex flex-col" suppressHydrationWarning>
        <AuthProvider>
          {children}
          <Toaster dir="rtl" position="bottom-left" richColors />
        </AuthProvider>
      </body>
    </html>
  );
}
