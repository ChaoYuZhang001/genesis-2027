/**
 * GENESIS · 星河报时
 *
 * A reproducible, sample-clocked score. The browser worker and the film
 * renderer use this same orchestra. All of the "samples" below are generated
 * from oscillators, resonant modes, seeded noise and a small spectral synth.
 * Time is in seconds, pitch in MIDI numbers (D major / B minor).
 */
export const RATE = 48000
export const DURATION = 90
export const FIREWORKS = Object.freeze([
  0, .75, 1.5, 2.25, 14, 19, 23, 27, 31, 35, 38, 41, 43, 45, 47, 49,
  52, 54, 56, 57, 58, 59, 60, 60.25, 60.5, 60.75, 61, 61.5, 62, 62.5,
  63, 64, 65, 66, 69, 73, 77, 79, 81, 83, 84, 85, 86, 87,
])

const TAU = 2 * Math.PI
const hz = note => 440 * 2 ** ((note - 69) / 12)
const samples = seconds => Math.round(seconds * RATE)
const clamp = x => Math.max(0, Math.min(1, x))
const wave = n => new Float32Array(n)

function random(seed) {
  return () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
}

// The same FFT produces the string instruments and the offline light cues.
// A real waveform follows from adding a cloud of random-phase partials.
export function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let mask = n >> 1
    while (j & mask) {
      j ^= mask
      mask >>= 1
    }
    j |= mask
    if (i < j) {
      const r = re[i], v = im[i]
      re[i] = re[j]
      im[i] = im[j]
      re[j] = r
      im[j] = v
    }
  }
  for (let m = 2; m <= n; m *= 2) {
    const half = m >> 1
    const a = Math.cos(TAU / m), b = -Math.sin(TAU / m)
    for (let i = 0; i < n; i += m) {
      let c = 1, s = 0
      for (let j = i; j < i + half; j++) {
        const k = j + half
        const r = c * re[k] - s * im[k]
        const v = s * re[k] + c * im[k]
        re[k] = re[j] - r
        im[k] = im[j] - v
        re[j] += r
        im[j] += v
        const next = a * c - b * s
        s = b * c + a * s
        c = next
      }
    }
  }
}

// Each register occupies one circular, spectrally constructed wave table.
// The width and colour of the overtone clouds mimic a string section and a
// wordless choir, with independent bow / breath fluctuations on each note.
function ensemble(choir) {
  const size = 65536, pitch = 220
  const bins = wave(size), real = wave(size), imag = wave(size)
  const rng = random(choir ? 11461 : 61711)
  for (let h = 1; h <= 24; h++) {
    const f = pitch * h
    const level = choir
      ? (1 / h + 1.18 * Math.exp(-(((f - 660) / 185) ** 2)) +
        .51 * Math.exp(-(((f - 1120) / 174) ** 2)) + .19 * Math.exp(-(((f - 2510) / 290) ** 2))) / Math.sqrt(h)
      : (1.12 + .31 * Math.cos(h * 2.1) + .21 * rng()) / (h ** .95)
    const center = f * size / RATE
    const sigma = 1.2 + center * (choir ? .006 : .008)
    const limit = Math.ceil(center + 4 * sigma)
    for (let j = Math.floor(center - 4 * sigma); j <= limit; j++) {
      bins[j] += level * Math.exp(-.5 * ((j - center) / sigma) ** 2) / Math.sqrt(sigma)
    }
  }
  for (let i = 0; i < size / 2; i++) {
    const angle = TAU * rng()
    real[i] = bins[i] * Math.cos(angle)
    imag[i] = bins[i] * Math.sin(angle)
  }
  fft(real, imag)
  let energy = 0
  for (const v of real) energy += v * v
  const scale = .46 * Math.sqrt(size / energy)
  for (let i = 0; i < size; i++) real[i] *= scale
  return real
}

// A damped mode specified by its initial amplitude, frequency and RT60.
// The second-order recurrence avoids trigonometry on every audio sample.
function mode(buffer, f, level, decay, phase = 0, start = 0) {
  if (f > RATE * .393) return
  const w = TAU * f / RATE
  const r = .001 ** (1 / (decay * RATE))
  const a = 2 * r * Math.cos(w), b = r * r
  let y1 = level * Math.sin(phase - w) / r
  let y2 = level * Math.sin(phase - 2 * w) / b
  const end = Math.min(buffer.length, start + samples(decay * 1.22))
  for (let i = start; i < end; i++) {
    const v = a * y1 - b * y2
    buffer[i] += v
    y2 = y1
    y1 = v
  }
}

function hammer(buffer, seconds, amount, tone, seed) {
  const rng = random(seed)
  let env = amount, lp = 0, body = 0
  const fall = .001 ** (1 / (seconds * RATE))
  const end = Math.min(buffer.length, samples(seconds))
  for (let i = 0; i < end; i++) {
    lp += tone * (rng() * 2 - 1 - lp)
    body += .09 * (lp - body)
    buffer[i] += (lp - .76 * body) * env
    env *= fall
  }
}

function tuned(kind, note) {
  const f = hz(note), seed = 11319 + note
  const seconds = { qin: 2.4, tine: 3.45, harp: 3, pizz: .9, bell: 9.8, tick: .43 }[kind]
  const data = wave(samples(seconds))
  if (kind === 'bell') {
    // A low bronze bell with paired modes. The slowly beating hum persists
    // after the brighter strike and its characteristic minor third die out.
    for (const [ratio, gain, decay] of [
      [.501, .19, 10], [1, .36, 10.8], [1.012, .19, 9.3],
      [2, .39, 9.7], [2.018, .14, 8.1], [2.387, .25, 8.4],
      [2.983, .14, 6.6], [3.998, .34, 8.3], [4.026, .16, 6.2],
      [4.79, .15, 5.6], [5.32, .086, 4.8], [6.052, .19, 5.7],
      [6.227, .096, 3.8], [8.071, .208, 4.65], [8.101, .095, 3.93],
      [9.82, .099, 3.43], [11.14, .153, 3.24], [12.091, .076, 2.81],
      [13.93, .104, 2.48], [18.34, .097, 1.48], [22.83, .083, 1.12],
      [25.61, .072, .78], [31.36, .05, .64], [38.94, .03, .48],
    ]) mode(data, f * ratio, gain, decay)
    hammer(data, .184, .86, .27, seed)
  } else if (kind === 'tine') {
    // A steel tine, its comb, a second sympathetic tine and the key click.
    mode(data, f, .76, 3.3)
    mode(data, f * .9986, .22, 2.35, .34)
    mode(data, f * 2.003, .19, 1.22)
    mode(data, f * 3.017, .057, .91)
    mode(data, f * 4.18, .1, .63)
    mode(data, f * 6.263, .135, .28)
    mode(data, f * 9.9, .04, .21)
    mode(data, 1470, .087, .075)
    hammer(data, .046, .25, .86, seed)
  } else if (kind === 'tick') {
    mode(data, f, .54, .36)
    mode(data, f * 2.66, .32, .15)
    mode(data, f * 4.89, .18, .072)
    mode(data, f * 7.13, .21, .038)
    mode(data, 1080, .34, .029, .64, samples(.022))
    hammer(data, .039, .53, .88, seed)
  } else {
    // Vary pluck position, string stiffness, sympathetic course and bridge.
    const isQin = kind === 'qin', short = kind === 'pizz'
    const position = isQin ? .146 : (short ? .327 : .25)
    const decay = isQin ? 2.55 : (short ? .93 : 3.55)
    for (let h = 1; h <= (isQin ? 17 : 10); h++) {
      const level = .83 * Math.sin(Math.PI * h * position) /
        (Math.sin(Math.PI * position) * h ** (isQin ? 1.62 : 1.96))
      const partial = f * h * Math.sqrt(1 + (isQin ? .000052 : .000028) * h * h)
      const length = decay / (.51 + .49 * h)
      mode(data, partial, level * .78, length)
      mode(data, partial * 1.0029, level * .32, length * .79, .12 * h)
    }
    mode(data, short ? 324 : 488, .085, .143)
    hammer(data, isQin ? .055 : .039, isQin ? .34 : .18, .47, seed)
  }
  return data
}

function drum(kind) {
  const data = wave(samples({ kick: .86, taiko: 1.59, boom: 2.75, clap: .47, hat: .37, crash: 3.4 }[kind]))
  const rng = random(0x452903)
  if (kind === 'kick' || kind === 'taiko' || kind === 'boom') {
    const deep = kind === 'boom', skin = kind === 'taiko'
    const f = deep ? 35 : (skin ? 74 : 47)
    let sweep = deep ? 112 : (skin ? 52 : 134)
    const rate = .001 ** (1 / samples(deep ? .49 : (skin ? .166 : .134)))
    let phase = 0, env = 1
    const decay = .001 ** (1 / samples(deep ? 2.2 : (skin ? 1.17 : .71)))
    for (let i = 0; i < data.length; i++) {
      phase += TAU * (f + sweep) / RATE
      const note = Math.sin(phase) + .15 * Math.sin(phase * 2 + .3)
      data[i] = (note - .143 * note ** 3) * env
      sweep *= rate
      env *= decay
    }
    if (skin) {
      mode(data, 120, .39, .91)
      mode(data, 159, .23, .89)
      mode(data, 227, .22, .56)
      mode(data, 371, .17, .26)
      mode(data, 657, .21, .15)
      mode(data, 1144, .09, .12)
    }
    hammer(data, deep ? .83 : .092, skin ? .61 : .43, deep ? .075 : .56, 19563)
  } else if (kind === 'clap') {
    mode(data, 177, .58, .31)
    mode(data, 305, .25, .206)
    mode(data, 443, .21, .116)
    let slow = 0, fast = 0, env = 0
    for (let i = 0; i < data.length; i++) {
      if (i === 0 || i === 523 || i === 1169 || i === 1521) env = 1
      const noise = rng() * 2 - 1
      slow += .16 * (noise - slow)
      fast += .86 * (noise - fast)
      data[i] += (fast - slow) * env
      env *= i < 1521 ? .9968 : .99963
    }
  } else {
    const big = kind === 'crash'
    let lo = 0, mid = 0, env = 1
    const decay = .001 ** (1 / data.length)
    for (let i = 0; i < data.length; i++) {
      const noise = rng() * 2 - 1
      lo += (big ? .28 : .62) * (noise - lo)
      mid += .97 * (noise - mid)
      data[i] = (mid - lo) * env * (big ? Math.min(1, i / 770) : 1)
      env *= decay
    }
    for (let i = 0; i < 32; i++) {
      mode(data, 3420 + rng() * 11200, .042, (big ? 1.9 : .34) * (.65 + rng()), rng() * TAU)
    }
  }
  return data
}

// Wind and rocket are evaluated in physical time. A point moving past the
// listener shortens, then lengthens the wavefronts by distance / sound speed.
function motion(kind, length, pitch) {
  const data = wave(samples(length))
  const rng = random(90661 + pitch * 237)
  let low = 0, body = 0, high = 0
  const rocket = kind === 'rocket', f = hz(pitch)
  for (let i = 0; i < data.length; i++) {
    const t = i / RATE, u = i / data.length
    const noise = rng() * 2 - 1
    low += .026 * (noise - low)
    body += (.073 + .28 * u) * (noise - body)
    high += .73 * (noise - high)
    if (rocket) {
      const x = (t - length * .64) * 107
      const distance = Math.sqrt(11 ** 2 + x * x)
      const phase = TAU * f * (t - distance / 343)
      const gain = Math.sin(u * Math.PI) * 11 / distance
      data[i] = gain * (.34 * Math.sin(phase) + .075 * Math.sin(phase * 2.06) + .84 * (high - body) + low)
    } else {
      const swell = u * u * (3 - 2 * u)
      data[i] = (.9 * low + body + .43 * (high - body)) * swell
    }
  }
  return data
}

function fireworksSample(seed = 127) {
  const rng = random(seed)
  const data = wave(samples(2.32))
  let low = 0, rumble = 0, air = 0, snap = 1, tail = 1
  let crackle = 0, previous = 0, pitch = 89, phase = 0
  for (let i = 0; i < data.length; i++) {
    const noise = rng() * 2 - 1
    low += .045 * (noise - low)
    rumble += .037 * (low - rumble)
    air += .31 * (noise - air)
    if (rng() < .0047 * tail && i > 3720) crackle = .38 + rng() * .56
    phase += TAU * (52 + pitch) / RATE
    data[i] = (.69 * Math.sin(phase) + 3.1 * low + .45 * noise) * snap +
      (3.4 * rumble + .51 * (air - low)) * tail +
      (noise - previous) * crackle * .58
    previous = noise
    pitch *= .99872
    snap *= .99928
    tail *= .99994
    crackle *= .993
  }
  // The burning stars pop independently after the main report. Each pop
  // leaves a diffuse fizz and a very short high ringing mode in the air.
  for (let i = 0; i < 78; i++) {
    const offset = samples(.085 + 1.65 * rng() ** 1.97)
    const length = samples(.006 + .053 * rng())
    const amount = (.16 + .81 * rng()) * (1 - offset / data.length)
    mode(data, 1680 + 4600 * rng(), .275 * amount, .023 + .045 * rng(), 0, offset)
    let gain = amount, lp = 0
    const decay = .001 ** (1 / length)
    for (let j = 0; j < length; j++) {
      const noise = rng() * 2 - 1
      lp += .29 * (noise - lp)
      data[offset + j] += gain * (noise - lp)
      gain *= decay
    }
  }
  return data
}

// Prepare the touch-triggered effect on the same worker as the score.
export function burstPair() {
  const pair = [fireworksSample(391), fireworksSample(917)]
  for (const channel of pair) {
    for (let i = 0; i < channel.length; i++) {
      channel[i] *= .092 * Math.min(1, i / 26, (channel.length - i) / 620)
    }
  }
  return pair
}

// The first note is reserved for the bass. Remaining notes are voiced
// individually across the orchestra. Shared notes survive a harmony change.
const chords = {
  d:  [38, 45, 50, 54, 57, 64],
  df: [30, 45, 50, 54, 57, 62],
  da: [33, 45, 50, 54, 57, 62],
  b:  [35, 42, 50, 54, 57, 61],
  g:  [31, 43, 50, 54, 59, 62],
  e:  [28, 40, 47, 50, 55, 59],
  s:  [33, 45, 50, 52, 55, 59],
  a:  [33, 45, 49, 52, 55, 64],
  ac: [37, 45, 49, 52, 57, 64],
  d6: [38, 45, 50, 54, 59, 64],
}

function arrange() {
  const rng = random(20270101)
  const events = []
  function play(t, kind, pitch, length, gain, pan = 0, room = .26, echo = 0) {
    events.push({
      start: samples(t), length: samples(length), kind, pitch, gain, pan, room, echo,
      id: events.length, seed: Math.floor(10000 * rng()) + 1,
    })
  }
  function pad(t, chord, length, gain, choir = 0) {
    const notes = chords[chord]
    for (let j = 1; j < notes.length; j++) {
      const pan = [0, .12, -.49, .25, .67, -.6][j]
      const level = [0, 1.15, .88, .87, .81, .72][j]
      play(t + .054 * rng(), 'strings', notes[j], length + .43, gain * level, pan, .41)
      if (choir && j >= 2 && j < 5) {
        play(t + .083, 'choir', notes[j] + 12, length + .62, choir * level, -.66 * pan, .58)
      }
    }
  }
  function harp(t, notes, spacing, gain, pan = -.35, kind = 'harp') {
    notes.forEach((note, i) => {
      if (note) play(t + i * spacing + rng() * .009, kind, note, 2.35,
        gain * (1 - i * .032) * (.87 + .18 * rng()), pan + i * .08, .39, .21)
    })
  }
  function tune(t, notes, gain, kind = 'flute', pan = .04) {
    notes.forEach(([at, note, length, intensity = 1]) => {
      play(t + at, kind, note, length, gain * intensity, pan, .53, .17)
    })
  }
  const kick = (t, gain = .43) => play(t, 'kick', 60, .79, gain, 0, .049)
  const drum = (t, gain = .27, pan = -.18, pitch = 60) => play(t, 'taiko', pitch, 1.48, gain, pan, .38)
  const bass = (t, note, length = .47, gain = .17) => play(t, 'bass', note, length, gain, 0, .027)
  const swell = (t, length, gain) => {
    play(t - length, 'rise', 60, length, gain, -.62, .37)
    play(t - length, 'rise', 66, length, gain, .62, .37)
  }
  function impact(t, intensity) {
    play(t, 'boom', 60, 2.65, .57 * intensity, 0, .21)
    play(t, 'crash', 60, 3, .116 * intensity, -.57, .5)
    play(t + .013, 'crash', 56, 3.2, .107 * intensity, .63, .55)
    drum(t, .32 * intensity)
  }
  function peal(t, power) {
    // The far side of the casting answers the first, low strike. Keeping
    // these slightly apart leaves the attack intelligible on phone speakers.
    play(t, 'bell', 38, 9.75, .51 * power, -.07, .66)
    play(t + .022, 'bell', 50, 4.81, .301 * power, .22, .68)
    play(t + .093, 'bell', 57, 3.18, .116 * power, -.56, .79)
  }

  // I. A glimpse of the birthday waltz before the stroke of the bell.
  impact(0, .88)
  pad(0, 'd6', 2.29, .093, .057)
  bass(0, 38, 2.3, .21)
  harp(0, [50, 57, 62, 64, 66, 69, 74, 78, 81], .063, .113)
  tune(0, [[0, 81, 2.35], [.375, 81, 1, .61], [.5, 83, 1.74], [1, 81, 1.2], [1.5, 86, 1.24]], .151, 'tine')
  tune(0, [[.47, 71, .52], [.98, 69, .52], [1.48, 74, 1.13]], .083)
  kick(.75, .36)
  kick(1.5)
  drum(2.25, .28, .32, 55)
  swell(2.83, 1.01, .17)

  // II. The city comes into focus. An escapement, the temple bell, and
  // a pentatonic question played between plucked strings and bamboo flute.
  peal(3, 1)
  impact(3, .63)
  pad(3.51, 'b', 3.27, .064)
  bass(3.76, 35, 2.44, .092)
  for (let i = 0; i < 92; i++) {
    const parity = i % 2
    play(4 + i * .5, 'tick', parity ? 71 : 76, .29,
      (parity ? .038 : .049) * (i < 14 ? 1.36 : .93), parity ? -.53 : .53, .4, .08)
  }
  harp(4.75, [47, 54, 62, 66, 69], .244, .113, -.48, 'qin')
  harp(6.712, [71, 76, 74], .097, .087, .24, 'qin')
  const opening = ['g', 'df', 's', 'b', 'g', 'a']
  opening.forEach((name, i) => {
    const t = 7 + i * 2, c = chords[name]
    pad(t, name, 1.92, .047 + i * .005, i >= 3 ? .024 : 0)
    bass(t, c[0], 1.86, .092)
    harp(t, [c[1], c[2], c[3], c[4], c[5]], .246, .085, -.46)
    harp(t + 1.47, [c[2] + 12, c[4] + 12], .258, .063, .19, 'qin')
    if (i >= 2) {
      drum(t, .181, -.26)
      drum(t + 1.5, .094 + .013 * i, .28, 65)
    }
  })
  tune(7, [
    [.04, 74, 1.03], [.99, 71, .49, .86], [1.48, 69, .54, .79],
    [2.01, 66, 1.24], [3.21, 64, .25, .78], [3.48, 66, .52],
    [4, 69, .94], [4.96, 71, .68], [5.67, 74, .29, .88],
    [5.97, 76, .49], [6.46, 74, 1.1], [7.61, 69, .32, .8],
    [8, 71, 1.11], [9.09, 69, .38, .78], [9.47, 66, .51],
    [9.99, 64, 1.47],
  ], .096)
  tune(6.91, [[0, 76, .092, .83], [1.008, 73, .082], [5.958, 69, .109], [9.986, 66, .087]], .068)
  swell(19, 2.47, .108)
  harp(18.25, [52, 57, 61, 64, 69, 73], .125, .094, -.28, 'qin')

  // Two eight-bar phrases in 4/4. Each phrase keeps the 3+3+2 plucked
  // accent, while the second introduces bowed figures and a wider drum line.
  const city = ['g', 'df', 'e', 'b', 'g', 'df', 'e', 's', 'b', 'g', 'd', 'a', 'b', 'g', 'd']
  city.forEach((name, i) => {
    const t = 19 + i * 2, c = chords[name]
    const full = i >= 8, level = full ? 1 : (i < 4 ? .67 : .84)
    pad(t, name, 1.944, .068 * level + .012, i >= 6 ? .029 : .012)
    if (i % 4 === 0) impact(t, i === 8 ? .94 : .53)
    const plucks = [c[1], c[3], c[4], c[2] + 12, c[4], c[3], c[5], c[4]]
    if (i % 2) [plucks[2], plucks[7]] = [plucks[5] + 12, plucks[1]]
    plucks.forEach((note, j) => {
      const accent = j % 3 === 0
      play(t + j * .25 + .008 * rng(), 'qin', note, accent ? 1.17 : .64,
        (.058 + (accent ? .033 : 0)) * (.92 + .15 * rng()),
        (j % 2 ? -.29 : .36), .34, .116)
      if (full || accent) {
        play(t + j * .25, 'pizz', note - 12, .37, (accent ? .128 : .076) * level,
          (j % 2 ? .43 : -.45), .25)
      }
      if (i > 1 && (j % 2 || full)) {
        play(t + j * .25 + (.002 + .006 * rng()), 'hat', 57 + 6 * rng(),
          j === 3 || j === 7 ? .3 : .084, (.044 + (j % 2) * .041) * level, j % 2 ? -.27 : .32, .22)
      }
    })
    const root = c[0]
    bass(t, root, .715, .205 * level)
    bass(t + .75, root + (i % 2 ? 12 : 0), .225, .16 * level)
    bass(t + 1, root, .435, .17 * level)
    bass(t + 1.5, root + (i % 4 === 2 ? 12 : 0), .39, .15 * level)
    kick(t, .47 * level)
    if (i % 2 || full) kick(t + .75, .34 * level)
    kick(t + 1.25, .37 * level)
    drum(t + 1, .22 * level, .23, 57)
    if (full || i >= 4) {
      play(t + 1, 'clap', i % 2 ? 60 : 59, .46, .18 * level, -.07, .48)
    }
    if (i % 4 === 3) {
      for (let j = 0; j < 4; j++) drum(t + 1.5 + j * .125, .105 + j * .037, j % 2 ? -.48 : .48, 67 - j * 3)
    }
  })
  tune(19, [
    [0, 71, .68], [.72, 74, .74], [1.48, 76, .46, .86], [1.97, 78, 1.29],
    [3.25, 76, .23, .72], [3.47, 74, .54], [4, 71, .83],
    [4.84, 69, .37], [5.24, 66, .72], [5.97, 69, .49], [6.46, 71, 1.08],
    [8.13, 74, .82], [8.97, 76, .48], [9.45, 78, .52],
    [10, 81, .74], [10.741, 78, .72], [11.475, 76, .43],
    [11.98, 74, .76], [12.75, 71, .69], [13.44, 69, .52], [13.98, 76, 1.45],
  ], .107)
  tune(35, [
    [0, 78, 1.4], [1.47, 76, .49], [1.97, 74, .69],
    [2.72, 71, .72], [3.45, 69, .59], [4, 74, .88],
    [4.98, 76, .48], [5.46, 78, .48], [5.99, 76, 1.46],
    [7.51, 69, .52], [8.01, 71, .69], [8.72, 74, .73], [9.49, 76, .49],
    [9.99, 78, .72], [10.74, 81, .67], [11.43, 83, .52], [11.96, 81, 1.62],
  ], .125, 'strings', -.14)
  tune(35, [
    [.04, 66, 1.31], [1.49, 64, .44], [2.02, 62, .66], [2.73, 59, .69],
    [3.47, 57, .49], [4.02, 62, .84], [5, 64, .42], [5.48, 66, .43],
    [6, 64, 1.43], [7.51, 57, .51], [8.01, 59, .67], [8.745, 62, .71],
    [9.49, 64, .48], [10, 66, .71], [10.75, 69, .66], [11.46, 71, .49], [12, 69, 1.62],
  ], .087)
  for (let i = 0; i < 7; i++) {
    const c = chords[city[8 + i]]
    harp(35.25 + 2 * i, [c[2] + 12, c[3] + 12, c[4] + 12, c[5] + 12], .375, .074, -.14, 'tine')
  }
  swell(35, 3.05, .15)
  swell(43, 1.97, .103)
  play(49, 'bell', 50, 3.81, .127, .29, .67)
  bass(49, 33, .78, .2)
  drum(49, .32)
  harp(49.04, [81, 76, 73, 69, 64, 61, 57, 52], .108, .119, -.4, 'qin')

  // Ten measured seconds. Each tooth of the escapement gets a higher overtone.
  ;['e', 'g', 'b', 's', 'a'].forEach((name, i) => {
    const t = 50 + i * 2
    pad(t, name, i === 4 ? 1.31 : 1.97, .053 + i * .009, .009 * i)
    bass(t, chords[name][0], i === 4 ? 1.19 : 1.79, .103 + .012 * i)
  })
  const teeth = [62, 64, 66, 69, 71, 74, 76, 78, 81, 85]
  for (let i = 0; i < 10; i++) {
    const t = 50 + i
    play(t, 'tick', teeth[i], .4, .224, i % 2 ? -.27 : .27, .58, .16)
    play(t + .023, 'tick', 88 + i % 2, .132, .108, i % 2 ? .34 : -.34, .38)
    play(t, 'tine', teeth[i] - 12, i === 9 ? .48 : 1.45, .123, .07, .38)
    kick(t, .39 + i * .01)
    drum(t, .21 + i * .009, .06, 56 + .39 * i)
    if (i < 9) {
      const n = i < 3 ? 2 : (i < 7 ? 4 : 8)
      for (let j = 1; j < n; j++) {
        drum(t + j / n, .047 + .009 * i + (j === n / 2 ? .063 : 0), j % 2 ? -.42 : .42, 65 + rng() * 4)
      }
    }
  }
  swell(59.43, 3.97, .167)
  harp(57, [52, 57, 62, 64, 69, 74, 76, 81], .25, .084, -.33, 'qin')

  // III. Midnight and a suspended arpeggio of falling sparks.
  peal(60, 1.177)
  impact(60, 1.06)
  pad(60.229, 'd6', 1.85, .097, .054)
  pad(62, 'g', 1.17, .086, .062)
  pad(63.18, 'da', 1.07, .072, .05)
  bass(60, 38, 1.91, .222)
  bass(62, 31, 1.12, .154)
  bass(63.16, 33, 1.33, .125)
  harp(60.012, [50, 57, 62, 66, 69, 74, 78], .106, .14, -.32, 'qin')
  tune(60, [[.338, 74, 1.4], [1.52, 78, .5], [2.03, 79, 1.18], [3.22, 78, 1.32]], .138, 'strings')
  for (let i = 0; i < 17; i++) {
    const descending = [90, 88, 86, 83, 81, 78, 76, 74, 71, 69, 66, 64, 62, 59, 57, 54, 50]
    play(60.37 + i * .155, 'tine', descending[i], 1.85, .058 + i * .002, .62 * Math.cos(i), .47, .23)
  }
  const climb = [45, 50, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90]
  climb.forEach((n, i) => play(62.78 + i * .112, 'harp', n, 1.52, .11, -.65 + i * .078, .51))
  swell(64.84, 2.34, .138)

  // IV. An anacrusis at 65.000, then two 3/4 variations. The first leaves
  // the exposed steel comb audible. The second brings back the city orchestra.
  const birthday = [
    [0, 69], [.375, 69], [.5, 71], [1, 69], [1.5, 74], [2, 73],
    [3, 69], [3.375, 69], [3.5, 71], [4, 69], [4.5, 76], [5, 74],
    [6, 69], [6.375, 69], [6.5, 81], [7, 78], [7.5, 74], [8, 73], [8.5, 71],
    [9, 79], [9.375, 79], [9.5, 78], [10, 74], [10.5, 76], [11, 74],
  ]
  for (let repeat = 0; repeat < 2; repeat++) {
    const t = 65 + 12 * repeat
    birthday.forEach(([at, note], i) => {
      const span = (birthday[i + 1]?.[0] ?? (repeat ? 13 : 12)) - at
      const touch = span < .25 ? .64 : (span >= 1 ? 1.09 : .95)
      play(t + at, 'tine', note, span + 1.13, touch * .164, -.084, .42, .11)
      play(t + at + .006, 'tine', note + 12, span + .71, touch * (repeat ? .081 : .063), .34, .36)
      if (repeat) {
        play(t + at, 'strings', note, span + .26, .092 * touch, -.28, .42)
        play(t + at + .018, 'flute', note - 12, span + .01, .072 * touch, .21, .41)
      }
    })
    const bars = repeat
      ? ['b', 'a', 'ac', 'd', 'b', 'g', 'da', 'd6']
      : ['d', 'a', 'a', 'd', 'df', 'g', 'da', 'd']
    bars.forEach((name, j) => {
      const at = t + .5 + 1.5 * j, c = chords[name]
      const strong = repeat || j > 3
      const end = j === 7
      const duration = end ? (repeat ? 1.56 : .85) : (j === 6 ? .98 : 1.46)
      pad(at, name, duration, strong ? .068 : .042, repeat ? .028 : 0)
      bass(at, c[0], duration * .9, strong ? .139 : .086)
      play(at, 'harp', c[0] + 12, 2, .146, -.21, .33)
      if (!end) {
        for (const beat of [.5, 1]) {
          const v = j === 6 && beat === 1 ? chords.a : c
          play(at + beat, 'pizz', v[2], .45, .081, -.42, .3)
          play(at + beat + .014, 'pizz', v[4], .44, .066, .36, .3)
          play(at + beat, 'tick', beat === 1 ? 79 : 74, .18, .038, .35, .37)
        }
        if (repeat || j % 2) {
          harp(at, [c[1], c[2], c[3], c[4], c[3], c[2]], .246, .075, -.42, 'qin')
        }
      }
      if (j === 6) {
        pad(at + 1, 'a', .413, .059)
        bass(at + 1, 33, .41, .14)
      }
      if (repeat) {
        kick(at, .29)
        if (!end) {
          drum(at + .5, .109, -.29, 66)
          drum(at + 1, .129, .32, 63)
        }
      }
    })
  }
  play(65, 'tick', 81, .37, .22, .11, .54)
  play(65, 'bell', 50, 3.5, .149, -.16, .49)
  harp(65, [38, 50, 54, 57, 62, 66, 69, 74], .056, .13, -.38)
  kick(65, .34)
  impact(65, .45)
  harp(67.625, [64, 69, 73], .11, .069, .14, 'qin')
  harp(70.62, [66, 69, 74], .119, .074, .09, 'qin')
  tune(71.48, [[0, 69, .72], [.75, 66, .71], [1.5, 67, 1.42], [3, 66, .84], [3.97, 64, .51], [4.49, 62, .81]], .079)
  swell(77, 1.82, .112)
  impact(77, .57)
  impact(83.5, .52)
  harp(86.37, [50, 54, 57, 62, 66, 69, 74, 76, 81, 85, 88], .137, .081, -.57)
  play(88, 'bell', 50, 2, .119, .12, .49)
  harp(88, [50, 57, 62, 66, 69, 71, 74, 78, 81, 86], .059, .106, -.43)
  play(88.55, 'tine', 86, 1.45, .077, .46, .39)

  FIREWORKS.forEach((time, i) => {
    const loud = time === 60 || time === 0
    const cluster = time > 60 && time < 63
    const pan = (i % 2 ? -1 : 1) * (.264 + .62 * rng())
    const level = (loud ? .31 : cluster ? .141 : time > 64 ? .081 : .157) * (.91 + .21 * rng())
    const p = 56 + rng() * 9
    play(time, 'fire', p, 2.2, level, pan, .51)
    play(time + .038 + rng() * .065, 'fire', p + 2.1, 1.9, .59 * level, -pan, .53)
    if (!cluster && time > 0 && time !== 60 && time !== 65) {
      const length = .423 + rng() * .24
      play(time - length, 'rocket', 78 + Math.floor(rng() * 11), length, level * .49, -pan, .3)
    }
  })
  return events.sort((a, b) => a.start - b.start)
}

// A separate dry bus, mono reverb send and dotted-eighth delay send keep
// bass and kick focused in the centre even when the room gets very wide.
class Buses {
  constructor(length) {
    this.left = wave(length)
    this.right = wave(length)
    this.hall = wave(length)
    this.delay = wave(length)
  }
}

function gains(event) {
  const angle = Math.PI * .25 * (1 + event.pan)
  return [event.gain * Math.cos(angle), event.gain * Math.sin(angle),
    event.gain * event.room, event.gain * event.echo]
}

function addSample(buses, event, i0, i1, relative, source, speed) {
  const { left, right, hall, delay } = buses
  const [l, r, wet, echo] = gains(event)
  const end = Math.min(event.length, Math.floor((source.length - 1) / speed))
  const attack = event.kind === 'bell' ? 100 : 26
  const release = Math.min(2600, Math.floor(end * .11))
  i1 = Math.min(i1, end - relative)
  for (let i = i0; i < i1; i++) {
    const age = i + relative, p = age * speed
    const j = Math.floor(p)
    const env = Math.min(1, age / attack, (end - age) / release)
    const x = env * (source[j] + (p - j) * (source[j + 1] - source[j]))
    left[i] += x * l
    right[i] += x * r
    hall[i] += x * wet
    delay[i] += x * echo
  }
}

function addSection(buses, event, i0, i1, relative, source) {
  const { left, right, hall, delay } = buses
  const [l, r, wet, echo] = gains(event)
  const choir = event.kind === 'choir'
  const pitch = hz(event.pitch) / 220
  const { length, seed } = event
  const attack = Math.min(length * .34, choir ? 15500 : 8740)
  const release = Math.min(length * .42, choir ? 22800 : 15300)
  const phase = seed * 47
  for (let i = i0; i < i1; i++) {
    const age = i + relative
    const p = pitch * age, j = Math.floor(p)
    const k = (j + phase) & 65535
    const env = Math.min(1, age / attack, (length - age) / release)
    const x = env * (2 - env) * (source[k] + (p - j) * (source[(k + 1) & 65535] - source[k]))
    left[i] += x * l
    right[i] += x * r
    hall[i] += x * wet
    delay[i] += x * echo
  }
}

function addSolo(buses, event, i0, i1, relative, tone, air) {
  const { left, right, hall, delay } = buses
  const [l, r, wet, echo] = gains(event)
  const flute = event.kind === 'flute'
  const step = hz(event.pitch) * 65536 / RATE
  const { length, seed } = event
  const attack = Math.min(length * .34, flute ? 3390 : 762)
  const release = Math.min(length * .37, flute ? 4220 : 2130)
  const speed = (4.84 + (seed % 13) * .061) * 65536 / RATE
  for (let i = i0; i < i1; i++) {
    const age = i + relative
    const env = Math.min(1, age / attack, (length - age) / release)
    let x
    if (flute) {
      const head = Math.max(0, 1 - age / 3110)
      const vibrato = tone[(age * speed + seed * 73) & 65535] * Math.min(1, age / 12800)
      const breath = tone[(age * 2.89 + seed * 7) & 65535]
      const p = (age + 10.45 * vibrato + 12 * breath + head * head * (24 + seed % 27)) * step
      x = (.876 * tone[p & 65535] + .246 * tone[(p * 2 + 15380) & 65535] +
        .151 * tone[(p * 3 + 5110) & 65535] + .06 * tone[(p * 4) & 65535]) *
        (1 + .089 * vibrato + .065 * breath)
      x += (.135 + head * .68 + .053 * x) * air[(age + seed * 13) & 65535]
    } else {
      const p = step * age
      x = .86 * tone[p & 65535] + .268 * tone[(2 * p + 9204) & 65535] +
        .126 * tone[(3 * p) & 65535] + .066 * tone[(4 * p) & 65535]
    }
    x *= env * (2 - env)
    left[i] += x * l
    right[i] += x * r
    hall[i] += x * wet
    delay[i] += x * echo
  }
}

// Eight incommensurable delay lines with a Householder feedback matrix,
// frequency-dependent damping, initial reflections and a stereo echo.
class Hall {
  constructor() {
    this.lengths = [1637, 1949, 2467, 2789, 3163, 3491, 3779, 4093]
    this.lines = this.lengths.map(n => wave(n))
    this.pointers = new Uint16Array(8)
    this.state = wave(8)
    this.early = wave(8192)
    this.echoL = wave(32768)
    this.echoR = wave(32768)
    this.clock = 0
    this.lpfL = this.lpfR = 0
  }

  mix({ left, right, hall, delay }) {
    const { lines, pointers, lengths, state, early, echoL, echoR } = this
    let { clock, lpfL, lpfR } = this
    for (let i = 0; i < left.length; i++, clock++) {
      const dl = echoL[(clock - 18000) & 32767]
      const dr = echoR[(clock - 27000) & 32767]
      lpfL += .49 * (dl - lpfL)
      lpfR += .49 * (dr - lpfR)
      echoL[clock & 32767] = delay[i] + lpfR * .32
      echoR[clock & 32767] = delay[i] * .82 + lpfL * .34
      early[clock & 8191] = hall[i] + .48 * (dl + dr)
      const send = early[(clock - 873) & 8191]
      let sum = 0
      for (let j = 0; j < 8; j++) {
        state[j] += .57 * (lines[j][pointers[j]] - state[j])
        sum += state[j]
      }
      for (let j = 0; j < 8; j++) {
        lines[j][pointers[j]] = (j % 2 ? -send : send) * .43 + .869 * (state[j] - .25 * sum)
        if (++pointers[j] === lengths[j]) pointers[j] = 0
      }
      left[i] += dl + .34 * early[(clock - 1043) & 8191] + .19 * early[(clock - 2468) & 8191] +
        .301 * (state[0] + state[3] - state[5] + state[6])
      right[i] += dr + .33 * early[(clock - 1419) & 8191] + .21 * early[(clock - 3011) & 8191] +
        .301 * (state[1] - state[2] + state[4] + state[7])
    }
    this.clock = clock
    this.lpfL = lpfL
    this.lpfR = lpfR
  }
}

function levelAt(t) {
  // Leave room for the first AAC transform and for each hard cut.
  if (t < .043) return .76 * clamp(t / .003) + .24 * clamp((t - .017) / .026)
  if (t > 2.54 && t < 3) return 1 - .963 * clamp((t - 2.54) / .38)
  if (t >= 5 && t < 19) return 1 - .128 * clamp((t - 5) / 2) * clamp((19 - t) / 7)
  if (t > 59.16 && t < 60) return 1 - .972 * clamp((t - 59.16) / .61)
  if (t > 64.56 && t < 65) return 1 - .922 * clamp((t - 64.56) / .36)
  if (t >= 65 && t < 77) return 1 - .119 * clamp((t - 65) / 1.1) * clamp((77 - t) / 5)
  if (t > 88.74) {
    const fade = clamp((90 - t) / 1.26)
    return fade * fade * (3 - 2 * fade)
  }
  return 1
}

function limit(v) {
  const a = Math.abs(v)
  if (a <= .559) return v
  const excess = a - .559
  return Math.sign(v) * (.559 + excess / Math.sqrt(1 + 27.2 * excess * excess))
}

class Master {
  constructor(seed) {
    this.rng = random(seed)
    this.leftDC = this.rightDC = this.energy = 0
  }

  print({ left, right }, start) {
    let { leftDC, rightDC, energy } = this
    const data = new Int16Array(2 * left.length)
    for (let i = 0; i < left.length; i++) {
      leftDC += .0021 * (left[i] - leftDC)
      rightDC += .0021 * (right[i] - rightDC)
      const l = left[i] - leftDC, r = right[i] - rightDC
      const power = .5 * (l * l + r * r)
      energy += (power - energy) * (power > energy ? .00089 : .000081)
      const trim = 1.626 / Math.sqrt(1 + 9.52 * energy)
      const fade = levelAt((start + i) / RATE)
      data[i * 2] = Math.round(fade * (32767 * limit(l * trim) + this.rng() - this.rng()))
      data[i * 2 + 1] = Math.round(fade * (32767 * limit(r * trim) + this.rng() - this.rng()))
    }
    this.energy = energy
    this.leftDC = leftDC
    this.rightDC = rightDC
    return data
  }
}

export class Score {
  constructor() {
    this.events = arrange()
    this.cache = new Map()
    this.sine = wave(65536)
    this.air = wave(65536)
    const rng = random(37140)
    let low = 0, high = 0
    for (let i = 0; i < 65536; i++) {
      this.sine[i] = Math.sin(TAU * i / 65536)
      const noise = rng() * 2 - 1
      low += .218 * (noise - low)
      high += .704 * (noise - high)
      this.air[i] = high - low
    }
    this.position = -1
  }

  // Render any interval. Continuous calls retain the room and master state.
  // For a cold seek the worker can start at a preceding second to warm them.
  render(start, length = RATE) {
    if (this.position !== start) {
      this.hall = new Hall()
      this.master = new Master(1237 + start)
    }
    const buses = new Buses(length)
    const { cache } = this
    for (const event of this.events) {
      if (event.start >= start + length) break
      const relative = start - event.start
      if (relative >= event.length) continue
      const i0 = Math.max(0, -relative), i1 = Math.min(length, event.length - relative)
      const { kind, pitch } = event
      if (kind === 'strings' || kind === 'choir') {
        if (!cache.has(kind)) cache.set(kind, ensemble(kind === 'choir'))
        addSection(buses, event, i0, i1, relative, cache.get(kind))
      } else if (kind === 'flute' || kind === 'bass') {
        addSolo(buses, event, i0, i1, relative, this.sine, this.air)
      } else {
        let key = kind, speed = 1
        const temporary = kind === 'rocket' || kind === 'rise'
        if (temporary) {
          key += event.id
          if (!cache.has(key)) cache.set(key, motion(kind, event.length / RATE, pitch))
        } else if (['qin', 'harp', 'tick', 'tine', 'pizz', 'bell'].includes(kind)) {
          const anchor = kind === 'bell' ? 38 : Math.round(pitch / 4) * 4
          key += anchor
          speed = 2 ** ((pitch - anchor) / 12)
          if (!cache.has(key)) cache.set(key, tuned(kind, anchor))
        } else {
          if (kind === 'fire') key += event.seed % 3
          speed = 2 ** ((pitch - 60) / 12)
          if (!cache.has(key)) {
            cache.set(key, kind === 'fire' ? fireworksSample(235 + event.seed % 3) : drum(kind))
          }
        }
        addSample(buses, event, i0, i1, relative, cache.get(key), speed)
        if (temporary && relative + length >= event.length) cache.delete(key)
      }
    }
    this.hall.mix(buses)
    this.position = start + length
    return this.master.print(buses, start)
  }
}

export const FFT_SIZE = 1024

// Both the Web Audio analyser and the offline FFT use a Blackman window and
// sum linear bin power in three bands. The soft knee preserves quieter notes.
export function bands(binPowers, rate = RATE) {
  const step = rate / FFT_SIZE
  let low = 0, mid = 0, high = 0
  for (let i = 1; i < binPowers.length && i * step < 14200; i++) {
    if (i * step < 170) low += binPowers[i]
    else if (i * step < 1900) mid += binPowers[i]
    else high += binPowers[i]
  }
  return {
    low: clamp(Math.log1p(57 * Math.sqrt(low)) * .485),
    mid: clamp(Math.log1p(72 * Math.sqrt(mid)) * .51),
    high: clamp(Math.log1p(270 * Math.sqrt(high)) * .49),
  }
}
