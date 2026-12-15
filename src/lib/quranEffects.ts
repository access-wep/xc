// مؤثرات صوتية اختيارية تحت التلاوة — تسجيلات حقيقية من Mixkit (رخصة مجانية للاستخدام التجاري).
// الملفات مستضافة معانا في public/audio (مش hotlink) عشان مفيش اعتماد على CDN خارجي ولا مشاكل CORS.
// كل مؤثر بيتشغّل في عنصر <audio> مستقل، عشان يشتغلوا مع بعض في نفس الوقت ومستوى كل واحد يتحكم فيه لوحده.

export type QuranEffectId = 'rain' | 'thunder' | 'fire'

export type QuranEffectsState = Record<QuranEffectId, boolean>

export const QURAN_EFFECT_ORDER: QuranEffectId[] = ['rain', 'thunder', 'fire']

export const QURAN_EFFECT_LABEL: Record<QuranEffectId, string> = {
  rain: 'مطر',
  thunder: 'رعد',
  fire: 'حطب ونار',
}

export const QURAN_EFFECT_DESC: Record<QuranEffectId, string> = {
  rain: 'مطر هادي مستمر',
  thunder: 'رعد بعيد كل شوية',
  fire: 'نار هادية وطقطقة حطب',
}

export const NO_EFFECTS: QuranEffectsState = { rain: false, thunder: false, fire: false }

export function activeEffects(state: QuranEffectsState): QuranEffectId[] {
  return QURAN_EFFECT_ORDER.filter((id) => state[id])
}

export function describeEffects(state: QuranEffectsState): string {
  const active = activeEffects(state)
  return active.length ? active.map((id) => QURAN_EFFECT_LABEL[id]).join(' + ') : 'بدون مؤثرات'
}

interface Track {
  src: string
  /** نسخة احتياطية من Mixkit لو الملف المحلي مش موجود (بنشيلها أول ما الملفات تبقى في الريبو) */
  fallbackSrc?: string
  loop: boolean
  /** مستوى نسبي جوه المؤثر نفسه عشان الطبقات تسمع متوازنة */
  trim: number
}

// ملفاتنا المحلية: مطر ٥٧ ثانية، رعد ١٨ ثانية، نار ٣١ ثانية + طبقة طقطقة ٤ ثواني (المصادر في public/audio/CREDITS.md)
const MIXKIT = 'https://assets.mixkit.co/active_storage/sfx'

const TRACKS: Record<QuranEffectId, Track[]> = {
  rain: [{ src: '/audio/rain.mp3', fallbackSrc: `${MIXKIT}/2394/2394-preview.mp3`, loop: true, trim: 0.95 }],
  thunder: [{ src: '/audio/thunder.mp3', fallbackSrc: `${MIXKIT}/1296/1296-preview.mp3`, loop: false, trim: 0.75 }],
  fire: [
    { src: '/audio/fire-bed.mp3', fallbackSrc: `${MIXKIT}/1736/1736-preview.mp3`, loop: true, trim: 0.9 },
    { src: '/audio/fire-crackle.mp3', fallbackSrc: `${MIXKIT}/1332/1332-preview.mp3`, loop: true, trim: 0.4 },
  ],
}

const THUNDER_GAP_MIN_MS = 4000
const THUNDER_GAP_MAX_MS = 9000

export class AmbientSound {
  private elements = new Map<string, HTMLAudioElement>()
  private state: QuranEffectsState = { ...NO_EFFECTS }
  private volume = 0.4
  /** ظرف الصوت ٠..١ عشان الفيد يبقى ناعم مع تشغيل/إيقاف التلاوة */
  private level = 1
  private thunderTimer: ReturnType<typeof setTimeout> | null = null
  private fadeTimer: ReturnType<typeof setInterval> | null = null
  private stopped = true

  private clamp(value: number, min = 0, max = 1): number {
    return Math.min(max, Math.max(min, value))
  }

  private element(id: QuranEffectId, index: number): HTMLAudioElement | null {
    if (typeof document === 'undefined') return null
    const key = `${id}:${index}`
    const existing = this.elements.get(key)
    if (existing) return existing
    const track = TRACKS[id][index]
    if (!track) return null
    const audio = document.createElement('audio')
    audio.src = track.src
    audio.loop = track.loop
    audio.preload = 'auto'
    audio.style.display = 'none'
    document.body.appendChild(audio)
    if (id === 'thunder') audio.addEventListener('ended', () => this.scheduleThunder())
    // لو الملف المحلي مش موجود (لسه ما اترفعش) نرجع لنسخة Mixkit
    audio.addEventListener('error', () => {
      if (track.fallbackSrc && audio.src !== track.fallbackSrc) {
        audio.src = track.fallbackSrc
        if (!this.stopped) void audio.play().catch(() => undefined)
      }
    })
    this.elements.set(key, audio)
    return audio
  }

  private applyVolume(id: QuranEffectId, index: number) {
    const audio = this.elements.get(`${id}:${index}`)
    const track = TRACKS[id][index]
    if (!audio || !track) return
    audio.volume = this.clamp(this.volume * track.trim * this.level)
  }

  private applyAllVolumes() {
    QURAN_EFFECT_ORDER.forEach((id) => {
      TRACKS[id].forEach((_, index) => this.applyVolume(id, index))
    })
  }

  private startEffect(id: QuranEffectId) {
    if (id === 'thunder') {
      const audio = this.element('thunder', 0)
      if (!audio) return
      this.applyVolume('thunder', 0)
      if (this.stopped) return
      audio.currentTime = 0
      void audio.play().catch(() => undefined)
      return
    }
    TRACKS[id].forEach((_, index) => {
      const audio = this.element(id, index)
      if (!audio) return
      this.applyVolume(id, index)
      if (this.stopped || !audio.paused) return
      void audio.play().catch(() => undefined)
    })
  }

  private stopEffect(id: QuranEffectId) {
    if (id === 'thunder' && this.thunderTimer) {
      clearTimeout(this.thunderTimer)
      this.thunderTimer = null
    }
    TRACKS[id].forEach((_, index) => {
      const audio = this.elements.get(`${id}:${index}`)
      if (!audio) return
      audio.pause()
      try {
        audio.currentTime = 0
      } catch {
        // تجاهل
      }
    })
  }

  private scheduleThunder() {
    if (!this.state.thunder || this.stopped) return
    if (this.thunderTimer) clearTimeout(this.thunderTimer)
    const gap = THUNDER_GAP_MIN_MS + Math.random() * (THUNDER_GAP_MAX_MS - THUNDER_GAP_MIN_MS)
    this.thunderTimer = setTimeout(() => {
      if (!this.state.thunder || this.stopped) return
      const audio = this.element('thunder', 0)
      if (!audio) return
      audio.currentTime = 0
      void audio.play().catch(() => undefined)
    }, gap)
  }

  setVolume(volume: number) {
    this.volume = this.clamp(volume)
    this.applyAllVolumes()
  }

  /** يشغّل/يقفل كل مؤثر لوحده، وأكتر من مؤثر يشتغلوا مع بعض */
  setState(next: QuranEffectsState) {
    this.state = { ...next }
    QURAN_EFFECT_ORDER.forEach((id) => {
      if (next[id]) this.startEffect(id)
      else this.stopEffect(id)
    })
  }

  isRunning(): boolean {
    return activeEffects(this.state).length > 0
  }

  private fadeTo(target: number, ms: number, done?: () => void) {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer)
      this.fadeTimer = null
    }
    const from = this.level
    const steps = Math.max(1, Math.round(ms / 30))
    let step = 0
    this.fadeTimer = setInterval(() => {
      step += 1
      this.level = from + (target - from) * (step / steps)
      if (step >= steps) {
        this.level = target
        if (this.fadeTimer) {
          clearInterval(this.fadeTimer)
          this.fadeTimer = null
        }
        this.applyAllVolumes()
        done?.()
        return
      }
      this.applyAllVolumes()
    }, 30)
  }

  /** يوقف المؤثرات بفيد قصير (لما التلاوة تتوقف أو تخلص أو تتغيّر) */
  pauseWithFade(ms = 350) {
    if (!this.isRunning()) return
    this.stopped = true
    if (this.thunderTimer) {
      clearTimeout(this.thunderTimer)
      this.thunderTimer = null
    }
    this.fadeTo(0, ms, () => {
      this.elements.forEach((audio) => {
        audio.pause()
        try {
          audio.currentTime = 0
        } catch {
          // تجاهل
        }
      })
    })
  }

  /** يشغّل المؤثرات المختارة بفيد قصير (مع التلاوة) */
  playWithFade(ms = 450) {
    // لازم نصفّر العلم دايمًا: المستخدم ممكن يفعّل مؤثر بعد ما التلاوة تبدأ
    this.stopped = false
    if (!this.isRunning()) {
      this.level = 1
      return
    }
    this.level = 0
    QURAN_EFFECT_ORDER.forEach((id) => {
      if (this.state[id]) this.startEffect(id)
    })
    this.applyAllVolumes()
    this.fadeTo(1, ms)
  }

  /** لما التلاوة تتغيّر: طفّي بهدوء وشغّل تاني */
  restart() {
    if (!this.isRunning()) return
    this.pauseWithFade(220)
    setTimeout(() => {
      if (this.isRunning()) this.playWithFade(400)
    }, 260)
  }

  stop() {
    this.state = { ...NO_EFFECTS }
    this.stopped = true
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer)
      this.fadeTimer = null
    }
    this.level = 1
    QURAN_EFFECT_ORDER.forEach((id) => this.stopEffect(id))
  }

  dispose() {
    this.stop()
    this.elements.forEach((audio) => {
      try {
        audio.remove()
      } catch {
        // تجاهل
      }
    })
    this.elements.clear()
  }
}
