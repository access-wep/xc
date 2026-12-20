import type { MetadataRoute } from 'next'

// Served at /manifest.webmanifest on every domain the project answers on, so the
// app installs the same way from nezami.kz.ci and from the pages.dev address.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'نظامي — Nezami',
    short_name: 'نظامي',
    description: 'نظّم وقتك، تابع عاداتك، وحقق أهدافك.',
    lang: 'ar',
    dir: 'rtl',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#030712',
    theme_color: '#059669',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
