import { useState } from 'react'
import { api } from '../api'
import { useToast } from '../hooks/useToast'
import { useStore } from '../store'
import type { User } from '../types'

const COLORS = [
  { name: 'yellow', swatch: 'bg-yellow-300' },
  { name: 'blue', swatch: 'bg-blue-400' },
  { name: 'green', swatch: 'bg-green-400' },
  { name: 'pink', swatch: 'bg-pink-400' },
  { name: 'purple', swatch: 'bg-purple-400' },
]

const AVATARS = ['🙂', '🦊', '🐙', '🦉', '🌵', '🚀', '🎧', '🍋']

export default function SettingsPage() {
  const user = useStore((s) => s.user)
  const setUser = useStore((s) => s.setUser)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const { toast } = useToast()

  async function update(changes: Partial<Pick<User, 'commentColor' | 'avatar' | 'theme'>>) {
    setError('')
    try {
      const next = await api<User>('/auth/settings', { method: 'PATCH', body: changes })
      setUser(next)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save')
      toast('Settings were not saved', 'error')
    }
  }

  if (!user) return null

  return (
    <div className="min-h-[calc(100vh-3rem)] bg-white">
    <div className="mx-auto max-w-xl px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold text-gray-900">Settings</h1>

      <section className="mb-8">
        <h2 className="mb-2 font-medium text-gray-900">Comment colour</h2>
        <p className="mb-3 text-sm text-gray-600">Used to highlight commented text in the editor.</p>
        <div className="flex gap-3">
          {COLORS.map((c) => (
            <button
              key={c.name}
              onClick={() => update({ commentColor: c.name })}
              aria-label={c.name}
              aria-pressed={user.commentColor === c.name}
              className={`h-8 w-8 rounded-full ${c.swatch} ${
                user.commentColor === c.name ? 'ring-2 ring-gray-900 ring-offset-2' : ''
              }`}
            />
          ))}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-2 font-medium text-gray-900">Avatar</h2>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              onClick={() => update({ avatar: a })}
              aria-label={`Avatar ${a}`}
              className={`flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-xl ${
                user.avatar === a ? 'ring-2 ring-gray-900' : ''
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-2 font-medium text-gray-900">Theme</h2>
        <div className="inline-flex overflow-hidden rounded border border-gray-300">
          {(['light', 'dark'] as const).map((t) => (
            <button
              key={t}
              onClick={() => update({ theme: t })}
              className={`px-4 py-1.5 text-sm capitalize ${
                user.theme === t ? 'bg-gray-900 text-white' : 'bg-white text-gray-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      <p className="h-5 text-sm text-green-700">{saved && 'Saved'}</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
    </div>
  )
}
