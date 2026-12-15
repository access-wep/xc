// مؤثرات صوتية اختيارية تحت التلاوة — طبقة صوت مستقلة تمامًا عن عنصر التلاوة.
// كل مؤثر بيتولّد بـ Web Audio (ضوضاء + فلاتر + طقطقة عشوائية) عشان مفيش ملفات خارجية ولا CORS،
// والمستخدم يقدر يشغّل أكتر من مؤثر في نفس الوقت.

export type QuranEffectId = 'rain' | 'thunder' | 'fire'

export type QuranEffectsState = Record<QuranEffectId, boolean>

export const QURAN_EFFECT_ORDER: QuranEffectId[] = ['rain', 'thunder', 'fire']

export const QURAN_EFFECT_LABEL: Record<QuranEffectId, string> = {
  rain: 'مطر',
  thunder: 'رعد',
  fire: 'حطب ونار',
}

export const QURAN_EFFECT_DESC: Record<QuranEffectId, string> = {
  rain: 'صوت مطر هادي',
  thunder: 'رعد بعيد كل شوية',
  fire: 'طقطقة حطب ونار مولعة',
}

export const NO_EFFECTS: QuranEffectsState = { rain: false, thunder: false, fire: false }

export function activeEffects(state: QuranEffectsState): QuranEffectId[] {
  return QURAN_EFFECT_ORDER.filter((id) => state[id])
}

export function describeEffects(state: QuranEffectsState): string {
  const active = activeEffects(state)
  return active.length ? active.map((id) => QURAN_EFFECT_LABEL[id]).join(' + ') : 'بدون مؤثرات'
}

const THUNDER_FIRST_MS = 1200
const THUNDER_MIN_MS = 4500
const THUNDER_MAX_MS = 9000
const CRACKLE_MIN_MS = 90
const CRACKLE_MAX_MS = 380

interface Layer {
  gain: GainNode
  sources: AudioBufferSourceNode[]
  timer: ReturnType<typeof setTimeout> | null
}

export class AmbientSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private layers = new Map<QuranEffectId, Layer>()
  private noiseCache = new Map<string, AudioBuffer>()
  private volume = 0.4

  private context(): AudioContext {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) throw new Error('Web Audio غير مدعوم')
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(this.ctx.destination)
    }
    return this.ctx
  }

  /** ضوضاء بيضاء أو بنّية (أعمق وأقرب لصوت النار) */
  private noiseBuffer(ctx: AudioContext, seconds: number, brown = false): AudioBuffer {
    const key = `${seconds}-${brown ? 'brown' : 'white'}`
    const cached = this.noiseCache.get(key)
    if (cached) return cached
    const length = Math.floor(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1
      if (brown) {
        last = (last + 0.02 * white) / 1.02
        data[index] = last * 3.2
      } else {
        last = 0.98 * last + 0.02 * white
        data[index] = white * 0.7 + last * 3
      }
    }
    this.noiseCache.set(key, buffer)
    return buffer
  }

  private makeLayer(id: QuranEffectId): Layer {
    const ctx = this.context()
    const gain = ctx.createGain()
    gain.gain.value = 0
    if (this.master) gain.connect(this.master)
    const layer: Layer = { gain, sources: [], timer: null }
    this.layers.set(id, layer)
    return layer
  }

  private stopLayer(id: QuranEffectId) {
    const layer = this.layers.get(id)
    const ctx = this.ctx
    if (!layer || !ctx) return
    this.layers.delete(id)
    if (layer.timer) {
      clearTimeout(layer.timer)
      layer.timer = null
    }
    const now = ctx.currentTime
    layer.gain.gain.cancelScheduledValues(now)
    layer.gain.gain.setTargetAtTime(0, now, 0.15)
    setTimeout(() => {
      layer.sources.forEach((source) => {
        try {
          source.stop()
        } catch {
          // المصدر ممكن يكون وقف خلاص
        }
      })
      try {
        layer.gain.disconnect()
      } catch {
        // تجاهل
      }
    }, 500)
  }

  private track(layer: Layer, source: AudioBufferSourceNode) {
    layer.sources.push(source)
    source.onended = () => {
      layer.sources = layer.sources.filter((item) => item !== source)
    }
  }

  private buildRain(ctx: AudioContext, layer: Layer) {
    const buffer = this.noiseBuffer(ctx, 4)

    const body = ctx.createBufferSource()
    body.buffer = buffer
    body.loop = true
    const bodyHigh = ctx.createBiquadFilter()
    bodyHigh.type = 'highpass'
    bodyHigh.frequency.value = 420
    const bodyLow = ctx.createBiquadFilter()
    bodyLow.type = 'lowpass'
    bodyLow.frequency.value = 2200
    const bodyGain = ctx.createGain()
    bodyGain.gain.value = 0.34
    body.connect(bodyHigh).connect(bodyLow).connect(bodyGain).connect(layer.gain)
    body.start()
    this.track(layer, body)

    const hiss = ctx.createBufferSource()
    hiss.buffer = buffer
    hiss.loop = true
    const hissBand = ctx.createBiquadFilter()
    hissBand.type = 'bandpass'
    hissBand.frequency.value = 5200
    hissBand.Q.value = 0.8
    const hissGain = ctx.createGain()
    hissGain.gain.value = 0.1
    hiss.connect(hissBand).connect(hissGain).connect(layer.gain)
    hiss.start()
    this.track(layer, hiss)
  }

  private scheduleThunder(ctx: AudioContext, layer: Layer, first = false) {
    const delay = first
      ? THUNDER_FIRST_MS
      : THUNDER_MIN_MS + Math.random() * (THUNDER_MAX_MS - THUNDER_MIN_MS)
    layer.timer = setTimeout(() => {
      if (this.layers.get('thunder') !== layer) return
      this.thunderBurst(ctx, layer)
      this.scheduleThunder(ctx, layer)
    }, delay)
  }

  private thunderBurst(ctx: AudioContext, layer: Layer) {
    const now = ctx.currentTime

    // الهدير: فلتر مفتوح نسبيًا (٩٠٠Hz بينزل لـ٢٦٠) عشان يسمع على سبيكر الموبايل مش بس على سماعة
    const rumble = ctx.createBufferSource()
    rumble.buffer = this.noiseBuffer(ctx, 4, true)
    rumble.playbackRate.value = 0.85
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.setValueAtTime(1000, now)
    low.frequency.exponentialRampToValueAtTime(280, now + 3.2)
    low.Q.value = 0.7
    const rumbleGain = ctx.createGain()
    rumbleGain.gain.setValueAtTime(0.0001, now)
    rumbleGain.gain.linearRampToValueAtTime(1.5, now + 0.09)
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6)
    rumble.connect(low).connect(rumbleGain).connect(layer.gain)
    rumble.start(now)
    rumble.stop(now + 3.8)
    this.track(layer, rumble)

    // قرقة في النص عشان الرعد يبان واضح ومش مجرد هدير خفيف
    const crack = ctx.createBufferSource()
    crack.buffer = this.noiseBuffer(ctx, 1)
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1100
    band.Q.value = 0.6
    const crackGain = ctx.createGain()
    crackGain.gain.setValueAtTime(0.0001, now)
    crackGain.gain.linearRampToValueAtTime(0.8, now + 0.03)
    crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7)
    crack.connect(band).connect(crackGain).connect(layer.gain)
    crack.start(now)
    crack.stop(now + 0.8)
    this.track(layer, crack)
  }

  /** نار: هدير منخفض مستمر + طقطقة حطب عشوائية */
  private buildFire(ctx: AudioContext, layer: Layer) {
    const rumble = ctx.createBufferSource()
    rumble.buffer = this.noiseBuffer(ctx, 4, true)
    rumble.loop = true
    const rumbleLow = ctx.createBiquadFilter()
    rumbleLow.type = 'lowpass'
    rumbleLow.frequency.value = 620
    const rumbleHigh = ctx.createBiquadFilter()
    rumbleHigh.type = 'highpass'
    rumbleHigh.frequency.value = 90
    const rumbleGain = ctx.createGain()
    rumbleGain.gain.value = 0.42
    rumble.connect(rumbleHigh).connect(rumbleLow).connect(rumbleGain).connect(layer.gain)
    rumble.start()
    this.track(layer, rumble)

    const air = ctx.createBufferSource()
    air.buffer = this.noiseBuffer(ctx, 4)
    air.loop = true
    const airBand = ctx.createBiquadFilter()
    airBand.type = 'bandpass'
    airBand.frequency.value = 2400
    airBand.Q.value = 0.7
    const airGain = ctx.createGain()
    airGain.gain.value = 0.045
    air.connect(airBand).connect(airGain).connect(layer.gain)
    air.start()
    this.track(layer, air)

    this.scheduleCrackle(ctx, layer)
  }

  private scheduleCrackle(ctx: AudioContext, layer: Layer) {
    const delay = CRACKLE_MIN_MS + Math.random() * (CRACKLE_MAX_MS - CRACKLE_MIN_MS)
    layer.timer = setTimeout(() => {
      if (this.layers.get('fire') !== layer) return
      this.crackle(ctx, layer)
      // أحيانًا طقطقة تانية ورا بعضها زي الحطب الحقيقي
      if (Math.random() < 0.35) setTimeout(() => this.crackle(ctx, layer), 40 + Math.random() * 90)
      this.scheduleCrackle(ctx, layer)
    }, delay)
  }

  private crackle(ctx: AudioContext, layer: Layer) {
    const now = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = this.noiseBuffer(ctx, 0.25)
    source.playbackRate.value = 0.8 + Math.random() * 0.9
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1100 + Math.random() * 2800
    band.Q.value = 1.2 + Math.random() * 2.4
    const gain = ctx.createGain()
    const peak = 0.12 + Math.random() * 0.55
    const duration = 0.03 + Math.random() * 0.1
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(peak, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    source.connect(band).connect(gain).connect(layer.gain)
    source.start(now)
    source.stop(now + duration + 0.05)
    this.track(layer, source)
  }

  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume))
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume * 0.7, this.ctx.currentTime, 0.15)
    }
  }

  /** يشغّل/يقفل كل مؤثر لوحده، وأكتر من مؤثر يشتغلوا مع بعض */
  setState(next: QuranEffectsState) {
    const ctx = this.context()
    void ctx.resume()
    for (const id of QURAN_EFFECT_ORDER) {
      const wanted = Boolean(next[id])
      const layer = this.layers.get(id)
      if (wanted && !layer) {
        const created = this.makeLayer(id)
        if (id === 'rain') this.buildRain(ctx, created)
        if (id === 'thunder') this.scheduleThunder(ctx, created, true)
        if (id === 'fire') this.buildFire(ctx, created)
        created.gain.gain.setTargetAtTime(1, ctx.currentTime, 0.25)
      } else if (!wanted && layer) {
        this.stopLayer(id)
      }
    }
    if (this.master) {
      this.master.gain.cancelScheduledValues(ctx.currentTime)
      this.master.gain.setTargetAtTime(this.volume * 0.7, ctx.currentTime, 0.2)
    }
  }

  isRunning(): boolean {
    return this.layers.size > 0
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend()
  }

  resume() {
    if (this.ctx && this.layers.size > 0 && this.ctx.state !== 'running') void this.ctx.resume()
  }

  stop() {
    QURAN_EFFECT_ORDER.forEach((id) => this.stopLayer(id))
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12)
  }

  dispose() {
    this.stop()
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
      this.master = null
      this.noiseCache.clear()
    }
  }
}
