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
  thunder: 'رعد وبرق قريب',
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

// ملفاتنا المحلية: مطر ٥٧ ثانية، هدير رعد ٤٧ ثانية (لوب مخفي)، ٣ قصفات رعد ٧-٨ ثواني، نار ٣١ ثانية + طبقة طقطقة ٤ ثواني (المصادر في public/audio/CREDITS.md)
const MIXKIT = 'https://assets.mixkit.co/active_storage/sfx'

const TRACKS: Record<QuranEffectId, Track[]> = {
  rain: [{ src: '/audio/rain.mp3', fallbackSrc: `${MIXKIT}/2394/2394-preview.mp3`, loop: true, trim: 0.95 }],
  thunder: [{ src: '/audio/thunder-bed.mp3', fallbackSrc: `${MIXKIT}/1296/1296-preview.mp3`, loop: true, trim: 0.5 }],
  fire: [
    { src: '/audio/fire-bed.mp3', fallbackSrc: `${MIXKIT}/1736/1736-preview.mp3`, loop: true, trim: 0.9 },
    { src: '/audio/fire-crackle.mp3', fallbackSrc: `${MIXKIT}/1332/1332-preview.mp3`, loop: true, trim: 0.4 },
  ],
}

/** قصفات الرعد اللي بتضرب فوق الهدير: كل واحدة ليها طابع مختلف (قريبة/بعيدة/متوسطة) */
interface ThunderClap {
  src: string
  fallbackSrc: string
  trim: number
}

const THUNDER_CLAPS: ThunderClap[] = [
  { src: '/audio/thunder-clap-close.mp3', fallbackSrc: `${MIXKIT}/1300/1300-preview.mp3`, trim: 1 },
  { src: '/audio/thunder-clap-far.mp3', fallbackSrc: `${MIXKIT}/1292/1292-preview.mp3`, trim: 0.8 },
  { src: '/audio/thunder-clap-mid.mp3', fallbackSrc: `${MIXKIT}/1299/1299-preview.mp3`, trim: 0.9 },
]

/** بين القصفات: ٤–٨ ثواني عشوائي، زي العاصفة الحقيقية */
const THUNDER_GAP_MIN_MS = 4000
const THUNDER_GAP_MAX_MS = 8000
const THUNDER_FIRST_MS = 1200
const CLAP_FADE_IN_MS = 140
const CLAP_FADE_OUT_MS = 320

export class AmbientSound {
  private elements = new Map<string, HTMLAudioElement>()
  private state: QuranEffectsState = { ...NO_EFFECTS }
  private volume = 0.4
  /** ظرف الصوت ٠..١ عشان الفيد يبقى ناعم مع تشغيل/إيقاف التلاوة */
  private level = 1
  private fadeTimer: ReturnType<typeof setInterval> | null = null
  /** ظرف لكل قصفة على حدة (فيد دخول/خروج) */
  private envelopes = new Map<string, number>()
  private clapTrim = new Map<string, number>()
  private clapFades = new Map<string, ReturnType<typeof setInterval>>()
  private clapTimer: ReturnType<typeof setTimeout> | null = null
  private lastClapIndex = -1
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
    const track = TRACKS[id][index]
    if (!track) return
    this.setElementVolume(`${id}:${index}`, track.trim)
  }

  private setElementVolume(key: string, trim: number) {
    const audio = this.elements.get(key)
    if (!audio) return
    const envelope = this.envelopes.get(key) ?? 1
    audio.volume = this.clamp(this.volume * trim * this.level * envelope)
  }

  private applyAllVolumes() {
    QURAN_EFFECT_ORDER.forEach((id) => {
      TRACKS[id].forEach((_, index) => this.applyVolume(id, index))
    })
    THUNDER_CLAPS.forEach((_, index) => this.setElementVolume(`clap:${index}`, this.clapTrim.get(`clap:${index}`) ?? 1))
  }

  /** عنصر صوتي لقصفة رعد (بيتعمل مرة واحدة ويفضل موجود) */
  private clapElement(index: number): HTMLAudioElement | null {
    if (typeof document === 'undefined') return null
    const key = `clap:${index}`
    const existing = this.elements.get(key)
    if (existing) return existing
    const clap = THUNDER_CLAPS[index]
    if (!clap) return null
    const audio = document.createElement('audio')
    audio.src = clap.src
    audio.preload = 'auto'
    audio.style.display = 'none'
    audio.addEventListener('ended', () => {
      this.envelopes.set(key, 0)
      this.setElementVolume(key, this.clapTrim.get(key) ?? clap.trim)
    })
    audio.addEventListener('error', () => {
      if (audio.src !== clap.fallbackSrc) {
        audio.src = clap.fallbackSrc
        if (!this.stopped && this.state.thunder) void audio.play().catch(() => undefined)
      }
    })
    document.body.appendChild(audio)
    this.elements.set(key, audio)
    return audio
  }

  /** يحرّك ظرف القصفة من قيمته الحالية للهدف، وبينادي done في الآخر */
  private rampClap(key: string, to: number, ms: number, done?: () => void) {
    const existing = this.clapFades.get(key)
    if (existing) {
      clearInterval(existing)
      this.clapFades.delete(key)
    }
    const from = this.envelopes.get(key) ?? 1
    const steps = Math.max(1, Math.round(ms / 25))
    let step = 0
    const timer = setInterval(() => {
      step += 1
      const value = from + (to - from) * (step / steps)
      this.envelopes.set(key, value)
      this.setElementVolume(key, this.clapTrim.get(key) ?? 1)
      if (step >= steps) {
        clearInterval(timer)
        this.clapFades.delete(key)
        this.envelopes.set(key, to)
        done?.()
      }
    }, 25)
    this.clapFades.set(key, timer)
  }

  /** قصفة واحدة: اختيار عشوائي من التسجيلات، بمستوى وشدة مختلفة كل مرة */
  private playClap() {
    if (this.stopped || !this.state.thunder) return
    // منكررش نفس القصفة ورا بعضها، عشان التنويع يبان
    let index = Math.floor(Math.random() * THUNDER_CLAPS.length)
    if (THUNDER_CLAPS.length > 1 && index === this.lastClapIndex) {
      index = (index + 1 + Math.floor(Math.random() * (THUNDER_CLAPS.length - 1))) % THUNDER_CLAPS.length
    }
    this.lastClapIndex = index
    const clap = THUNDER_CLAPS[index]
    const key = `clap:${index}`
    const audio = this.clapElement(index)
    if (!clap || !audio) return
    const trim = clap.trim * (0.75 + Math.random() * 0.25)
    this.clapTrim.set(key, trim)
    try {
      audio.currentTime = 0
    } catch {
      // تجاهل
    }
    this.envelopes.set(key, 0)
    this.setElementVolume(key, trim)
    void audio.play().catch(() => undefined)
    this.rampClap(key, 1, CLAP_FADE_IN_MS)
    const durationMs = Number.isFinite(audio.duration) ? audio.duration * 1000 : 6000
    const outAt = Math.max(CLAP_FADE_IN_MS + 300, durationMs - CLAP_FADE_OUT_MS)
    window.setTimeout(() => {
      if (this.stopped || !this.state.thunder) return
      this.rampClap(key, 0, CLAP_FADE_OUT_MS, () => audio.pause())
    }, outAt)
    this.scheduleClap()
  }

  private scheduleClap(delay?: number) {
    if (this.clapTimer) {
      clearTimeout(this.clapTimer)
      this.clapTimer = null
    }
    if (this.stopped || !this.state.thunder) return
    const wait = delay ?? THUNDER_GAP_MIN_MS + Math.random() * (THUNDER_GAP_MAX_MS - THUNDER_GAP_MIN_MS)
    this.clapTimer = setTimeout(() => {
      this.clapTimer = null
      this.playClap()
    }, wait)
  }

  private stopClaps() {
    if (this.clapTimer) {
      clearTimeout(this.clapTimer)
      this.clapTimer = null
    }
    this.clapFades.forEach((timer) => clearInterval(timer))
    this.clapFades.clear()
    THUNDER_CLAPS.forEach((_, index) => {
      const key = `clap:${index}`
      const audio = this.elements.get(key)
      this.envelopes.set(key, 1)
      if (!audio) return
      audio.pause()
      try {
        audio.currentTime = 0
      } catch {
        // تجاهل
      }
    })
  }

  private startEffect(id: QuranEffectId) {
    TRACKS[id].forEach((_, index) => {
      const audio = this.element(id, index)
      if (!audio) return
      this.applyVolume(id, index)
      if (this.stopped || !audio.paused) return
      void audio.play().catch(() => undefined)
    })
    if (id === 'thunder' && !this.stopped) this.scheduleClap(THUNDER_FIRST_MS)
  }

  private stopEffect(id: QuranEffectId) {
    if (id === 'thunder') this.stopClaps()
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
    if (this.clapTimer) {
      clearTimeout(this.clapTimer)
      this.clapTimer = null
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
