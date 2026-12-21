import type { MetadataRoute } from 'next'
import { siteUrl } from '@/app/seo'

// Public marketing and legal pages are open to crawlers; the app itself
// (dashboard, admin, API) stays out of the index.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard', '/admin', '/api'],
      },
    ],
    sitemap: siteUrl('/sitemap.xml'),
    host: siteUrl('/'),
  }
}
