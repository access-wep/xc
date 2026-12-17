import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { SiteBrandProvider } from "@/contexts/SiteBrandContext";
import { getSiteBrand } from "@/lib/siteBrand.server";
import { CosmicBackground } from "@/components/ui/CosmicBackground";

export const runtime = 'edge';

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getSiteBrand();
  return {
    title: {
      default: `${brand.ar} - نظّم وقتك، حقق أهدافك`,
      template: `%s | ${brand.ar}`,
    },
    description:
      "منصة احترافية لتنظيم الوقت والمهام. أنشئ جداول مخصصة، تابع إنجازاتك، وحقق أهدافك بكفاءة.",
    keywords: [
      "تنظيم الوقت",
      "إدارة المهام",
      "جدول يومي",
      "إنتاجية",
      brand.ar,
      brand.en,
    ],
    authors: [{ name: `${brand.en} Team` }],
    openGraph: {
      title: `${brand.ar} - نظّم وقتك، حقق أهدافك`,
      description:
        "منصة احترافية لتنظيم الوقت والمهام. أنشئ جداول مخصصة، تابع إنجازاتك، وحقق أهدافك بكفاءة.",
      type: "website",
      locale: "ar_SA",
      siteName: brand.ar,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const brand = await getSiteBrand();
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('fekrto-theme');
                if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans relative">
        <CosmicBackground />
        <SiteBrandProvider brand={brand}>
          <ThemeProvider>
            <CurrencyProvider>
              <AuthProvider>
                {children}
              </AuthProvider>
            </CurrencyProvider>
          </ThemeProvider>
        </SiteBrandProvider>
      </body>
    </html>
  );
}
