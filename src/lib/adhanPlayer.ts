'use client'

import { adhanTrack } from '@/lib/adhan'

export interface AdhanPlaybackState {
  /** id of the track playing right now */
  playing: string | null
  /** id of the track that is starting */
  loading: string | null
  /** the browser refused to start the sound without a tap first */
  blocked: boolean
}

type Listener = (state: AdhanPlaybackState) => void

/**
 * One <audio> element for the whole app: the muezzin list uses it for a
 * preview, and the runner uses it for the adhan itself when the prayer's time
 * comes. Starting a second track always stops the first, so two adhans can
 * never talk over each other.
 */
class AdhanPlayer {
  private element: HTMLAudioElement | null = null
  private listeners = new Set<Listener>()
  private state: AdhanPlaybackState = { playing: null, loading: null, blocked: false }

  private audio(): HTMLAudioElement {
    if (this.element) return this.element
    const element = new Audio()
    element.preload = 'none'
    element.addEventListener('ended', () => this.patch({ playing: null, loading: null }))
    element.addEventListener('error', () => this.patch({ playing: null, loading: null }))
    this.element = element
    return element
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    listener(this.state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  get(): AdhanPlaybackState {
    return this.state
  }

  private patch(next: Partial<AdhanPlaybackState>) {
    this.state = { ...this.state, ...next }
    this.listeners.forEach(listener => listener(this.state))
  }

  /** Play one track from the start. Returns false when the browser said no. */
  async play(id: string, volume = 70): Promise<boolean> {
    const track = adhanTrack(id)
    if (!track) return false
    const audio = this.audio()
    this.patch({ loading: id, blocked: false })
    try {
      const url = new URL(track.src, window.location.origin).href
      if (audio.src !== url) {
        audio.src = url
        audio.load()
      }
      audio.currentTime = 0
      audio.volume = Math.min(1, Math.max(0, volume / 100))
      await audio.play()
      this.patch({ playing: id, loading: null })
      return true
    } catch {
      this.patch({ playing: null, loading: null, blocked: true })
      return false
    }
  }

  stop() {
    if (this.element) {
      this.element.pause()
      try {
        this.element.currentTime = 0
      } catch {
        /* nothing was playing */
      }
    }
    this.patch({ playing: null, loading: null })
  }

  toggle(id: string, volume = 70): Promise<boolean> {
    if (this.state.playing === id) {
      this.stop()
      return Promise.resolve(false)
    }
    return this.play(id, volume)
  }
}

export const adhanPlayer = new AdhanPlayer()
'use client'

import { adhanTrack } from '@/lib/adhan'

export interface AdhanPlaybackState {
  /** id of the track playing right now */
  playing: string | null
  /** id of the track that is starting */
  loading: string | null
  /** the browser refused to start the sound without a tap first */
  blocked: boolean
}

type Listener = (state: AdhanPlaybackState) => void

/**
 * One <audio> element for the whole app: the muezzin list uses it for a
 * preview, and the runner uses it for the adhan itself when the prayer's time
 * comes. Starting a second track always stops the first, so two adhans can
 * never talk over each other.
 */
class AdhanPlayer {
  private element: HTMLAudioElement | null = null
  private listeners = new Set<Listener>()
  private state: AdhanPlaybackState = { playing: null, loading: null, blocked: false }

  private audio(): HTMLAudioElement {
    if (this.element) return this.element
    const element = new Audio()
    element.preload = 'none'
    element.addEventListener('ended', () => this.patch({ playing: null, loading: null }))
    element.addEventListener('error', () => this.patch({ playing: null, loading: null }))
    this.element = element
    return element
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    listener(this.state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  get(): AdhanPlaybackState {
    return this.state
  }

  private patch(next: Partial<AdhanPlaybackState>) {
    this.state = { ...this.state, ...next }
    for (const listener of this.listeners) listener(this.state)
  }

  /** Play one track from the start. Returns false when the browser said no. */
  async play(id: string, volume = 70): Promise<boolean> {
    const track = adhanTrack(id)
    if (!track) return false
    const audio = this.audio()
    this.patch({ loading: id, blocked: false })
    try {
      const url = new URL(track.src, window.location.origin).href
      if (audio.src !== url) {
        audio.src = url
        audio.load()
      }
      audio.currentTime = 0
      audio.volume = Math.min(1, Math.max(0, volume / 100))
      await audio.play()
      this.patch({ playing: id, loading: null })
      return true
    } catch {
      this.patch({ playing: null, loading: null, blocked: true })
      return false
    }
  }

  stop() {
    if (this.element) {
      this.element.pause()
      try {
        this.element.currentTime = 0
      } catch {
        /* nothing was playing */
      }
    }
    this.patch({ playing: null, loading: null })
  }

  toggle(id: string, volume = 70): Promise<boolean> {
    if (this.state.playing === id) {
      this.stop()
      return Promise.resolve(false)
    }
    return this.play(id, volume)
  }
}

export const adhanPlayer = new AdhanPlayer()
