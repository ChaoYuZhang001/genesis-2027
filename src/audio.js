import ScoreWorker from './score-worker.js?worker&inline'
import { Score, RATE, DURATION, FFT_SIZE, bands, burstPair } from './score.js'

const position = t => Math.max(0, Math.min(DURATION, Number.isFinite(t) ? t : 0))
const silent = () => ({ low: 0, mid: 0, high: 0 })

/**
 * Soundtrack for the director and the walkable world. Construct early and
 * call unlock() from a user gesture. No network audio, no microphone input.
 * Retained audio is 90 × 192 kB, with a small window of Web Audio buffers.
 */
export class Soundtrack {
  constructor() {
    this.blocks = new Array(DURATION)
    this.sources = new Map()
    this.bursts = new Set()
    this.waiting = new Set()
    this.offset = 0
    this.priority = -1
    this.active = this.muted = this.disposed = this.failed = false
    try {
      this.worker = new ScoreWorker()
      this.worker.onmessage = ({ data }) => {
        if (data.done) {
          this.worker?.terminate()
          this.worker = null
        } else {
          if (data.pair && !this.effect) this.pair = data.pair
          this.store(data.index, data.block)
        }
      }
      this.worker.onerror = e => {
        e.preventDefault()
        this.fallback()
      }
    } catch {
      this.fallback()
    }
  }

  // A site with a strict worker policy can still play the same score. Small
  // slices keep the page responsive while avoiding a second download.
  async fallback() {
    this.worker?.terminate()
    this.worker = null
    try {
      const main = new Score(), urgent = new Score()
      urgent.cache = main.cache
      const n = RATE / 8
      let next = 0
      while (next < DURATION) {
        const seek = this.priority > next && !this.blocks[this.priority]
        const i = seek ? this.priority : next++
        const score = seek ? urgent : main
        const block = new Int16Array(RATE * 2)
        const preRoll = seek && score.position !== i * RATE ? RATE / 2 : 0
        for (let j = -preRoll; j < RATE; j += n) {
          if (this.disposed) return
          const slice = score.render(i * RATE + j, n)
          if (j >= 0) block.set(slice, j * 2)
          await new Promise(resolve => setTimeout(resolve, 0))
        }
        if (i === 0 && !this.effect) this.pair = burstPair()
        this.store(i, block)
      }
    } catch {
      this.failed = true
      this.release(false)
    }
  }

  store(index, block) {
    if (this.disposed) return
    this.blocks[index] = block
    for (const job of this.waiting) {
      if (job.index !== index) continue
      this.waiting.delete(job)
      job.resolve(true)
    }
    if (this.active && this.context && index < this.currentTime() + 5) this.schedule()
  }

  release(result) {
    for (const job of this.waiting) job.resolve(result)
    this.waiting.clear()
  }

  prioritize(index) {
    if (index < 0 || index >= DURATION || this.blocks[index]) return
    this.priority = index
    this.worker?.postMessage(index)
  }

  ready(t = this.offset) {
    if (this.disposed || this.failed) return Promise.resolve(false)
    const index = Math.min(DURATION - 1, Math.floor(position(t)))
    if (this.blocks[index]) return Promise.resolve(true)
    this.prioritize(index)
    return new Promise(resolve => this.waiting.add({ index, resolve }))
  }

  async unlock() {
    if (this.disposed || this.failed) return false
    try {
      if (!this.context) {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return false
        try {
          this.context = new Audio({ sampleRate: RATE, latencyHint: 'interactive' })
        } catch {
          this.context = new Audio()
        }
        const ctx = this.context
        this.analyser = ctx.createAnalyser()
        this.analyser.fftSize = FFT_SIZE
        this.analyser.smoothingTimeConstant = 0
        this.bins = new Float32Array(this.analyser.frequencyBinCount)
        // Reserve headroom for a rapid series of interactive fireworks.
        // This saturator only affects the effects bus, never the score.
        this.fxLimiter = ctx.createWaveShaper()
        this.fxLimiter.curve = Float32Array.from({ length: 2049 }, (_, i) =>
          .215 * Math.tanh((i / 1024 - 1) / .215))
        this.fxLimiter.connect(this.analyser)
        this.volume = ctx.createGain()
        this.volume.gain.value = this.muted ? 0 : 1
        this.analyser.connect(this.volume)
        this.volume.connect(ctx.destination)
      }
      const ctx = this.context
      // resume() must stay in the synchronous part of the tap handler.
      if (ctx.state !== 'running') await ctx.resume()
      if (this.active && !this.bus) this.play(this.currentTime())
      return await this.ready(this.currentTime())
    } catch {
      return false
    }
  }

  currentTime() {
    if (!this.active) return this.offset
    const elapsed = this.bus
      ? this.context.currentTime - this.origin
      : (performance.now() - this.started) / 1000
    return position(this.offset + Math.max(0, elapsed))
  }

  play(t = this.currentTime()) {
    if (this.disposed) return
    this.stopSources()
    this.offset = position(t)
    this.started = performance.now()
    this.active = this.offset < DURATION
    const ctx = this.context
    if (!ctx || !this.active) return
    // A cold seek can arrive before the synthesis worker. Keep the transport
    // exactly on the cue until the block exists, preserving its first attack.
    this.origin = this.blocks[Math.floor(this.offset)] ? ctx.currentTime + .008 : Infinity
    this.bus = ctx.createGain()
    this.fadeIn = ![0, 3, 60, 65].includes(this.offset)
    this.bus.connect(this.analyser)
    this.schedule()
    this.timer = setInterval(() => this.schedule(), 480)
  }

  schedule() {
    const ctx = this.context
    if (!this.bus || !ctx || this.disposed) return
    const now = ctx.currentTime
    if (!Number.isFinite(this.origin) && this.blocks[Math.floor(this.offset)]) this.origin = now + .008
    if (this.fadeIn && Number.isFinite(this.origin)) {
      this.bus.gain.setValueAtTime(0, this.origin)
      this.bus.gain.linearRampToValueAtTime(1, this.origin + .005)
      this.fadeIn = false
    }
    const time = this.offset + Math.max(0, now - this.origin)
    if (time >= DURATION) {
      this.pause()
      return
    }
    for (let index = Math.floor(time); index < Math.min(DURATION, time + 5); index++) {
      if (this.sources.has(index)) continue
      const block = this.blocks[index]
      if (!block) {
        if (index <= time + 1) this.prioritize(index)
        break
      }
      const buffer = ctx.createBuffer(2, RATE, RATE)
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      for (let j = 0; j < RATE; j++) {
        left[j] = block[2 * j] / 32768
        right[j] = block[2 * j + 1] / 32768
      }
      const node = ctx.createBufferSource()
      node.buffer = buffer
      node.connect(this.bus)
      node.onended = () => {
        node.disconnect()
        if (this.sources.get(index) === node) this.sources.delete(index)
      }
      const start = this.origin + index - this.offset
      const skipped = Math.max(0, time - index)
      node.start(Math.max(now, start, this.origin), skipped)
      this.sources.set(index, node)
    }
  }

  stopSources() {
    clearInterval(this.timer)
    if (!this.bus) return
    const old = this.bus, now = this.context.currentTime
    const level = old.gain.value
    old.gain.cancelScheduledValues(now)
    old.gain.setValueAtTime(level, now)
    old.gain.linearRampToValueAtTime(0, now + .007)
    for (const node of this.sources.values()) node.stop(now + .008)
    this.sources.clear()
    this.bus = null
    setTimeout(() => old.disconnect(), 40)
  }

  pause() {
    this.offset = this.currentTime()
    this.active = false
    this.stopSources()
  }

  seek(t) {
    if (this.active) this.play(t)
    else {
      this.offset = position(t)
      this.prioritize(Math.floor(this.offset))
    }
  }

  setMuted(value) {
    this.muted = !!value
    if (!this.volume || this.disposed) return
    const t = this.context.currentTime
    this.volume.gain.cancelScheduledValues(t)
    this.volume.gain.setTargetAtTime(this.muted ? 0 : 1, t, .011)
  }

  spectrum() {
    if (!this.analyser || this.disposed) return silent()
    this.analyser.getFloatFrequencyData(this.bins)
    for (let i = 0; i < this.bins.length; i++) this.bins[i] = 10 ** (this.bins[i] * .1)
    return bands(this.bins, this.context.sampleRate)
  }

  // A real-time one-shot, audible during both a pause and a camera move.
  burst() {
    const ctx = this.context
    if (!ctx || this.disposed || this.bursts.size >= 12) return
    if (!this.effect) {
      const [a, b] = this.pair || burstPair()
      this.effect = ctx.createBuffer(2, a.length, RATE)
      this.effect.getChannelData(0).set(a)
      this.effect.getChannelData(1).set(b)
      this.pair = null
    }
    const source = ctx.createBufferSource(), level = ctx.createGain()
    source.buffer = this.effect
    source.playbackRate.value = .88 + Math.random() * .42
    level.gain.value = 1 / Math.sqrt(1 + this.bursts.size)
    source.connect(level)
    level.connect(this.fxLimiter)
    this.bursts.add(source)
    source.onended = () => {
      source.disconnect()
      level.disconnect()
      this.bursts.delete(source)
    }
    source.start()
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.pause()
    this.worker?.terminate()
    this.worker = null
    this.release(false)
    for (const source of this.bursts) {
      source.stop()
      source.disconnect()
    }
    this.bursts.clear()
    this.blocks.length = 0
    this.effect = this.pair = null
    this.fxLimiter?.disconnect()
    this.analyser?.disconnect()
    this.volume?.disconnect()
    this.context?.close().catch(() => {})
  }
}
