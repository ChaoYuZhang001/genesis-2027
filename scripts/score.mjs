#!/usr/bin/env node
// Render the exact browser score and one RGB-like frequency triplet per
// video frame. This tool never writes a raw frame sequence or a third file.
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { Score, DURATION, RATE, FFT_SIZE, fft, bands } from '../src/score.js'

const [, , wavName, cuesName] = process.argv
if (!wavName || !cuesName || resolve(wavName) === resolve(cuesName)) {
  throw Error('Usage: node scripts/score.mjs soundtrack.wav spectrum.json')
}
const fps = 60
const bytes = RATE * DURATION * 4
const wav = Buffer.alloc(44 + bytes)
wav.write('RIFF', 0)
wav.writeUInt32LE(36 + bytes, 4)
wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(2, 22)
wav.writeUInt32LE(RATE, 24)
wav.writeUInt32LE(RATE * 4, 28)
wav.writeUInt16LE(4, 32)
wav.writeUInt16LE(16, 34)
wav.write('data', 36)
wav.writeUInt32LE(bytes, 40)
const score = new Score()
let peak = 0
for (let t = 0; t < DURATION; t++) {
  const block = score.render(t * RATE)
  for (let i = 0; i < block.length; i++) {
    const value = block[i]
    peak = Math.max(peak, Math.abs(value))
    wav.writeInt16LE(value, 44 + t * RATE * 4 + 2 * i)
  }
}
if (!peak || peak >= 32767) throw Error('Invalid master level')

const n = FFT_SIZE
const real = new Float64Array(n), imag = new Float64Array(n)
const power = new Float64Array(n / 2), window = new Float64Array(n)
for (let i = 0; i < n; i++) {
  const a = Math.PI * 2 * i / n
  window[i] = (.42 - .5 * Math.cos(a) + .08 * Math.cos(a * 2)) / (65536 * n)
}
const cues = []
for (let frame = 0; frame < DURATION * fps; frame++) {
  // Centre the window on this exposure, including the instantaneous attack.
  const start = Math.round((frame + .5) * RATE / fps) - n / 2
  for (let i = 0; i < n; i++) {
    const p = (start + i) * 4
    real[i] = p < 0 || p >= bytes ? 0 :
      (wav.readInt16LE(44 + p) + wav.readInt16LE(46 + p)) * window[i]
    imag[i] = 0
  }
  fft(real, imag)
  for (let i = 0; i < power.length; i++) power[i] = real[i] ** 2 + imag[i] ** 2
  const cue = bands(power)
  for (const key of Object.keys(cue)) cue[key] = Math.round(cue[key] * 10000) / 10000
  cues.push(cue)
}
// Compare the emitted PCM to the three film cuts. Use a sustained pre-cut
// lull and the first sample above 24% full scale as the onset reference.
const attacks = [3, 60, 65].map(second => {
  const origin = second * RATE
  function magnitude(offset) {
    const p = 44 + 4 * (origin + offset)
    return Math.max(Math.abs(wav.readInt16LE(p)), Math.abs(wav.readInt16LE(p + 2))) / 32768
  }
  const tolerance = 2 * RATE / fps
  let offset = -Math.round(.005 * RATE)
  while (offset <= tolerance && magnitude(offset) < .24) offset++
  if (offset < 0 || offset > tolerance || cues[second * fps].mid < .8) {
    throw Error('Audio transient is outside its exposure at ' + second + 's')
  }
  return { frame: second * fps, offsetSamples: offset }
})
for (const path of [wavName, cuesName]) await mkdir(dirname(resolve(path)), { recursive: true })
await writeFile(wavName, wav)
await writeFile(cuesName, JSON.stringify(cues))
console.log('GENESIS score', JSON.stringify({
  duration: DURATION, rate: RATE, channels: 2, samples: RATE * DURATION,
  events: score.events.length, peakDBFS: +(20 * Math.log10(peak / 32768)).toFixed(2),
  frames: cues.length, fps, attacks,
}))
