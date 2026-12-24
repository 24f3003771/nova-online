/** The sounds of the live draw, made in the browser itself, so there are no audio files to load. */
export type DrawSounds = {
  /** Call from a click: browsers only let a page make sound after one. */
  wake: () => void
  mute: (off: boolean) => void
  count: () => void
  go: () => void
  tick: () => void
  land: (step: number) => void
  finish: () => void
  /** The buzzer of a wrong guess */
  wrong: () => void
  close: () => void
}

/** One note of a C major scale for each zone, so the draw climbs as it goes. */
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]

export function drawSounds(): DrawSounds {
  let ctx: AudioContext | null = null
  let out: GainNode | null = null
  let muted = false

  const wake = () => {
    if (typeof AudioContext === 'undefined') return
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createGain()
      out.gain.value = muted ? 0 : 0.7
      // Keeps notes that overlap from crackling
      out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }

  /** One note that fades out. `to` slides the pitch. */
  const note = (freq: number, length: number, volume: number, type: OscillatorType = 'sine', after = 0, to?: number) => {
    if (!ctx || !out) return
    const at = ctx.currentTime + after
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, at)
    if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    osc.connect(gain).connect(out)
    osc.start(at)
    osc.stop(at + length + 0.02)
  }

  return {
    wake,
    mute: (off) => { muted = off; if (out) out.gain.value = off ? 0 : 0.7 },
    count: () => { note(440, 0.35, 0.5, 'triangle'); note(110, 0.3, 0.6, 'sine', 0, 55) },
    go: () => { note(880, 0.8, 0.5, 'triangle'); note(1318.5, 0.8, 0.25, 'triangle'); note(220, 0.6, 0.5, 'sawtooth', 0, 880) },
    tick: () => note(1500, 0.03, 0.08, 'square'),
    land: (step) => {
      const freq = SCALE[step % SCALE.length]
      note(160, 0.25, 0.8, 'sine', 0, 50)
      note(freq, 0.6, 0.4, 'triangle')
      note(freq * 2, 0.5, 0.15, 'sine', 0.05)
    },
    finish: () => {
      ;[523.25, 659.25, 783.99].forEach((freq, i) => note(freq, 0.25, 0.4, 'triangle', 0.5 + i * 0.14))
      ;[523.25, 659.25, 783.99, 1046.5].forEach((freq) => note(freq, 1.8, 0.3, 'triangle', 0.92))
      note(130.8, 1.6, 0.5, 'sine', 0.92)
    },
    wrong: () => { note(150, 0.7, 0.5, 'sawtooth', 0, 110); note(157, 0.7, 0.35, 'square', 0, 115) },
    close: () => { ctx?.close().catch(() => {}); ctx = null; out = null },
  }
}
