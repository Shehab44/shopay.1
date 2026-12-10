import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider } from "@/components/providers/AuthProvider";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "متجر النور | ALNOOR STORE — تسوّق الأدوات المنزلية والكهربائية",
  description:
    "متجر النور (ALNOOR STORE) الرسمي للأدوات المنزلية والكهربائية ومستلزمات العائلة — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس.",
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
