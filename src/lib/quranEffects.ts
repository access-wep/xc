// مؤثرات صوتية اختيارية تحت التلاوة — طبقة صوت مستقلة تمامًا عن عنصر التلاوة.
// المطر والرعد بيتولّدوا بـ Web Audio (noise + فلاتر) عشان مفيش ملفات خارجية ولا CORS.
export type QuranEffectKind = 'none' | 'rain' | 'thunder' | 'rain_thunder'

export const QURAN_EFFECT_LABEL: Record<QuranEffectKind, string> = {
  none: 'بدون مؤثرات',
  rain: 'مطر',
  thunder: 'رعد',
  rain_thunder: 'مطر ورعد',
}

const THUNDER_MIN_MS = 7000
const THUNDER_MAX_MS = 15000

export class AmbientSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private sources: Array<AudioBufferSourceNode> = []
  private thunderTimer: ReturnType<typeof setTimeout> | null = null
  private kind: QuranEffectKind = 'none'
  private volume = 0.4

  getKind(): QuranEffectKind {
    return this.kind
  }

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

  private noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1
      // ترشيح بسيط يخلي الضوضاء أقرب لصوت طبيعي مش حاد
      last = 0.98 * last + 0.02 * white
      data[index] = white * 0.7 + last * 3
    }
    return buffer
  }

  private stopSources() {
    this.sources.forEach((source) => {
      try {
        source.stop()
      } catch {
        // المصدر ممكن يكون وقف خلاص
      }
    })
    this.sources = []
    if (this.thunderTimer) {
      clearTimeout(this.thunderTimer)
      this.thunderTimer = null
    }
  }

  private buildRain(ctx: AudioContext) {
    const master = this.master
    if (!master) return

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
    body.connect(bodyHigh).connect(bodyLow).connect(bodyGain).connect(master)
    body.start()

    const hiss = ctx.createBufferSource()
    hiss.buffer = buffer
    hiss.loop = true
    const hissBand = ctx.createBiquadFilter()
    hissBand.type = 'bandpass'
    hissBand.frequency.value = 5200
    hissBand.Q.value = 0.8
    const hissGain = ctx.createGain()
    hissGain.gain.value = 0.1
    hiss.connect(hissBand).connect(hissGain).connect(master)
    hiss.start()

    this.sources.push(body, hiss)
  }

  private scheduleThunder(ctx: AudioContext) {
    const master = this.master
    if (!master) return
    const buffer = this.noiseBuffer(ctx, 3)
    const delay = THUNDER_MIN_MS + Math.random() * (THUNDER_MAX_MS - THUNDER_MIN_MS)
    this.thunderTimer = setTimeout(() => {
      this.playThunderBurst(ctx, buffer)
      this.scheduleThunder(ctx)
    }, delay)
  }

  private playThunderBurst(ctx: AudioContext, buffer: AudioBuffer) {
    const master = this.master
    if (!master || this.kind === 'none') return
    const now = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 140
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.9, now + 0.18)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.7)
    source.connect(low).connect(gain).connect(master)
    source.start(now)
    source.stop(now + 3)
    source.onended = () => {
      this.sources = this.sources.filter((item) => item !== source)
    }
    this.sources.push(source)
  }

  setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume))
    if (this.master && this.ctx && this.kind !== 'none') {
      this.master.gain.setTargetAtTime(this.volume * 0.5, this.ctx.currentTime, 0.15)
    }
  }

  start(kind: QuranEffectKind) {
    this.kind = kind
    this.stopSources()
    if (kind === 'none') {
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12)
      }
      return
    }
    const ctx = this.context()
    void ctx.resume()
    if (kind === 'rain' || kind === 'rain_thunder') this.buildRain(ctx)
    if (kind === 'thunder' || kind === 'rain_thunder') this.scheduleThunder(ctx)
    if (this.master) {
      this.master.gain.cancelScheduledValues(ctx.currentTime)
      this.master.gain.setTargetAtTime(this.volume * 0.5, ctx.currentTime, 0.2)
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend()
  }

  resume() {
    if (this.ctx && this.kind !== 'none' && this.ctx.state !== 'running') void this.ctx.resume()
  }

  stop() {
    this.kind = 'none'
    this.stopSources()
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12)
  }

  dispose() {
    this.stop()
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
      this.master = null
    }
  }
}
