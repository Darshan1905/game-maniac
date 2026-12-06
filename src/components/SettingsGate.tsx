import { useState, type FormEvent } from 'react'
import { ArrowLeft, Lock } from 'lucide-react'

const SETTINGS_PASSWORD = 'Game@2k26'

export function SettingsGate({
  shopName,
  onBack,
  onUnlock,
}: {
  shopName: string
  onBack: () => void
  onUnlock: () => void
}) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (password === SETTINGS_PASSWORD) {
      onUnlock()
      return
    }
    setError('Wrong password')
    setPassword('')
  }

  return (
    <div className="app-shell flex min-h-svh items-center justify-center pb-8">
      <form onSubmit={submit} className="surface w-full max-w-sm space-y-4 p-5 rise">
        <div className="flex items-start gap-3">
          <button
            type="button"
            className="btn btn-ghost p-2"
            onClick={onBack}
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-[var(--accent)]">
              <Lock size={18} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold">Settings</h1>
              <p className="text-sm text-[var(--muted)]">{shopName} · enter password</p>
            </div>
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="settings-password">
            Password
          </label>
          <input
            id="settings-password"
            type="password"
            className="field"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError(null)
            }}
            placeholder="••••••••"
            autoComplete="current-password"
            autoFocus
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" className="btn btn-primary w-full">
          Unlock Settings
        </button>
      </form>
    </div>
  )
}
