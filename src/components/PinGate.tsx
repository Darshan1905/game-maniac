import { useState } from 'react'
import { Lock } from 'lucide-react'

export function PinGate({
  shopName,
  pin,
  onUnlock,
}: {
  shopName: string
  pin: string
  onUnlock: () => void
}) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (value === pin) {
      sessionStorage.setItem('gz_unlocked', '1')
      onUnlock()
      return
    }
    setError(true)
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-4">
      <form onSubmit={submit} className="surface w-full max-w-sm space-y-4 p-6 rise">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-[var(--accent)]">
            <Lock size={20} />
          </div>
          <div>
            <h1 className="text-xl font-semibold">{shopName}</h1>
            <p className="text-sm text-[var(--muted)]">Enter PIN to continue</p>
          </div>
        </div>
        <input
          className="field text-center text-2xl tracking-[0.35em]"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError(false)
          }}
          inputMode="numeric"
          autoFocus
          placeholder="••••"
        />
        {error && <p className="text-sm text-[var(--danger)]">Wrong PIN</p>}
        <button type="submit" className="btn btn-primary w-full">
          Unlock
        </button>
      </form>
    </div>
  )
}
