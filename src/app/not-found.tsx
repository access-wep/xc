// Keep the existing Next.js 404 view while making its generated route run on Cloudflare Pages.
export const runtime = 'edge'
export { default } from 'next/dist/client/components/not-found-error'
