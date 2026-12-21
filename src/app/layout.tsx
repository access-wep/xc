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
import { PwaRegister } from "@/components/PwaRegister";
import { SITE_URL, siteUrl } from "@/app/seo";

export const runtime = 'edge';

export const viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const SITE_DESCRIPTION =
  "نظامي منصة عربية لتنظيم الوقت والمهام: جدول يومي، عادات شهرية، جداول وقوالب جاهزة، ورد قرآن، وتقارير إنجاز — ابدأ مجانًا.";

/** Site-level structured data so search engines read «نظامي» as one product. */
function siteStructuredData(brand: { ar: string; en: string }) {
  const organizationId = siteUrl("/#organization");
  const websiteId = siteUrl("/#website");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: brand.ar,
        alternateName: brand.en,
        url: siteUrl("/"),
        logo: {
          "@type": "ImageObject",
          url: siteUrl("/icons/icon-512.png"),
          width: 512,
          height: 512,
        },
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl("/"),
        name: brand.ar,
        alternateName: brand.en,
        inLanguage: "ar",
        publisher: { "@id": organizationId },
      },
      {
        "@type": "SoftwareApplication",
        "@id": siteUrl("/#app"),
        name: brand.ar,
        alternateName: brand.en,
        applicationCategory: "ProductivityApplication",
        applicationSubCategory: "Time management",
        operatingSystem: "Web",
        url: siteUrl("/"),
        inLanguage: "ar",
        description: SITE_DESCRIPTION,
        publisher: { "@id": organizationId },
        isPartOf: { "@id": websiteId },
      },
    ],
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { brand, defaultLocale } = await getSiteConfig();
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${brand.ar} - نظّم وقتك، حقق أهدافك`,
      template: `%s | ${brand.ar}`,
    },
    // Relative canonical: every page points at itself on the main domain, so the
    // pages.dev address is treated as a duplicate instead of a second site.
    alternates: { canonical: "./" },
    robots: { index: true, follow: true },
    description: SITE_DESCRIPTION,
    keywords: [
      "تنظيم الوقت",
      "إدارة المهام",
      "جدول يومي",
      "إنتاجية",
      brand.ar,
      brand.en,
    ],
    authors: [{ name: `${brand.en} Team` }],
    manifest: "/manifest.webmanifest",
    applicationName: brand.ar,
    appleWebApp: {
      capable: true,
      title: brand.ar,
      statusBarStyle: "black-translucent",
    },
    icons: {
      icon: [
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
    },
    openGraph: {
      // Share-card copy: no dashes or separators, so WhatsApp does not break the line.
      title: `${brand.ar}: نظّم وقتك وحقق أهدافك`,
      description: `${brand.ar} ينظّم يومك وعاداتك ووردك في مكان واحد. ابدأ مجانًا.`,
      type: "website",
      locale: defaultLocale === "ar" ? "ar_SA" : defaultLocale,
      siteName: brand.ar,
      url: "./",
    },
    twitter: {
      card: "summary_large_image",
      title: `${brand.ar} - نظّم وقتك، حقق أهدافك`,
      description: SITE_DESCRIPTION,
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
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteStructuredData(brand)),
          }}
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
        <PwaRegister />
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
