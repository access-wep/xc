'use client'

import { useEffect } from 'react'

/**
 * Registers the service worker that gives the installed app an offline page.
 * It never caches pages or API responses, so signing out or switching accounts
 * cannot leave another person's data behind.
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator)) return
    const local = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    if (window.location.protocol !== 'https:' && !local) return

    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* installability still works without it */
      })
    }

    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }, [])

  return null
}
