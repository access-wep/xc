// Shared SEO constants. Kept next to the app so every absolute URL we emit
// (canonical, sitemap, Open Graph, structured data) uses one origin instead of
// whatever host the request arrived on.
export const SITE_URL = 'https://nezami.kz.ci'

/** Build an absolute URL for a site path, e.g. siteUrl('/about'). */
export function siteUrl(path = '/'): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}
