let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) audioCtx = new Ctx()
  return audioCtx
}

/** Unlock audio on first user gesture (browsers block autoplay). */
export function unlockAudio() {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    void ctx.resume()
  }
}

export async function requestNotifyPermission() {
  if (!('Notification' in window)) return
  if (Notification.permission === 'default') {
    try {
      await Notification.requestPermission()
    } catch {
      // ignore
    }
  }
}

function beepOnce(ctx: AudioContext, at: number, freq = 880) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.22, at + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.2)
}

/** Play 5 short beeps. */
export async function playFiveBeeps() {
  const ctx = getAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    await ctx.resume()
  }
  const start = ctx.currentTime + 0.05
  for (let i = 0; i < 5; i += 1) {
    beepOnce(ctx, start + i * 0.28, i === 4 ? 990 : 820)
  }
}

export function showBrowserNotification(title: string, body: string) {
  if (!('Notification' in window)) return
  if (Notification.permission !== 'granted') return
  try {
    const n = new Notification(title, {
      body,
      silent: true,
      tag: `gz-${title}-${body}`.slice(0, 80),
    })
    window.setTimeout(() => n.close(), 8000)
  } catch {
    // ignore
  }
}

export type AlertKind = 'warning' | 'complete'

export interface AlertEvent {
  id: string
  kind: AlertKind
  title: string
  body: string
  at: number
}
