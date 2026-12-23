// Keep synthesis outside the render loop. One second of interleaved PCM
// transfers ownership to the page at a time, without serializing raw arrays.
import { Score, DURATION, RATE, burstPair } from './score.js'

const main = new Score()
const urgent = new Score()
urgent.cache = main.cache
let next = 0, jump = -1
const rendered = new Uint8Array(DURATION)
const channel = new MessageChannel()

self.onmessage = ({ data: second }) => {
  // A visitor can go directly to the candles before the rest has rendered.
  if (second > next && second < DURATION && !rendered[second]) jump = second
}
channel.port1.onmessage = () => {
  const seek = jump > next && jump < DURATION
  const index = seek ? jump++ : next++
  const score = seek ? urgent : main
  const start = index * RATE
  if (seek && score.position !== start) score.render(start - RATE / 2, RATE / 2)
  const block = score.render(start)
  rendered[index] = 1
  if (index === 0) {
    const pair = burstPair()
    self.postMessage({ index, block, pair }, [block.buffer, pair[0].buffer, pair[1].buffer])
  } else self.postMessage({ index, block }, [block.buffer])
  // Yield to seek requests between blocks. The uninterrupted pass replaces
  // cold-seek chunks so the final in-memory score always matches the film.
  if (next < DURATION) channel.port2.postMessage(0)
  else {
    self.postMessage({ done: true })
    self.close()
  }
}
channel.port2.postMessage(0)
