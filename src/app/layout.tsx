import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { SiteBrandProvider } from "@/contexts/SiteBrandContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { DateFormatProvider } from "@/contexts/DateFormatContext";
import { getSiteConfig } from "@/lib/siteBrand.server";
import { resolveRequestLocale } from "@/lib/locale.server";
import { getDirection, getLocale } from "@/locales";
import { CosmicBackground } from "@/components/ui/CosmicBackground";

export const runtime = 'edge';

export async function generateMetadata(): Promise<Metadata> {
  const { brand, defaultLocale } = await getSiteConfig();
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
      locale: defaultLocale === "ar" ? "ar_SA" : defaultLocale,
      siteName: brand.ar,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { brand, defaultLocale } = await getSiteConfig();
  const locale = resolveRequestLocale(defaultLocale);
  const localeInfo = getLocale(locale);
  return (
    <html lang={localeInfo.code} dir={getDirection(locale)} suppressHydrationWarning>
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
          <CurrencyProvider>
            <AuthProvider>
              <LanguageProvider initialLocale={locale}>
                <ThemeProvider>
                  <DateFormatProvider>
                    {children}
                  </DateFormatProvider>
                </ThemeProvider>
              </LanguageProvider>
            </AuthProvider>
          </CurrencyProvider>
        </SiteBrandProvider>
      </body>
    </html>
  );
}
