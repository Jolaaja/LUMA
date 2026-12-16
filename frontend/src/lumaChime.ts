export type ChimeTone = 'signature' | 'soft' | 'bright'

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext {
  if (typeof window === 'undefined' || !window.AudioContext) throw new Error('Web Audio is not supported by this browser.')
  audioContext ??= new window.AudioContext()
  return audioContext
}

export async function unlockLumaChime(): Promise<void> {
  const context = getAudioContext()
  if (context.state !== 'running') await context.resume()
  if (context.state !== 'running') throw new Error('Audio is not available.')
}

export async function playLumaChime(volume: number, tone: ChimeTone): Promise<void> {
  await unlockLumaChime()
  const context = getAudioContext()
  const notes: Record<ChimeTone, number[]> = {
    signature: [659.25, 880, 1174.66],
    soft: [523.25, 659.25, 783.99],
    bright: [783.99, 987.77, 1318.51],
  }
  const level = Math.max(0, Math.min(100, volume)) / 100
  notes[tone].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.22
    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    oscillator.type = tone === 'soft' ? 'sine' : 'triangle'
    oscillator.frequency.setValueAtTime(frequency, start)
    envelope.gain.setValueAtTime(0.0001, start)
    envelope.gain.linearRampToValueAtTime(0.22 * level, start + 0.035)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.34)
    oscillator.connect(envelope)
    envelope.connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.36)
  })
}
