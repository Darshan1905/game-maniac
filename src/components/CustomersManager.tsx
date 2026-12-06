import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { useCustomers } from '../hooks/useCustomers'

export function CustomersManager() {
  const { customers, loading, rename, remove, add } = useCustomers()
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [newName, setNewName] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.nameKey.includes(q),
    )
  }, [customers, query])

  function flash(text: string) {
    setMessage(text)
    window.setTimeout(() => setMessage(null), 1500)
  }

  function startEdit(id: string, name: string) {
    setEditingId(id)
    setEditName(name)
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName('')
  }

  async function saveEdit() {
    if (!editingId) return
    const name = editName.trim()
    if (!name) {
      flash('Name is required')
      return
    }
    await rename(editingId, name)
    cancelEdit()
    flash('Updated')
  }

  async function handleRemove(id: string, name: string) {
    if (!confirm(`Remove saved customer “${name}”? Past entries stay as they are.`)) return
    if (editingId === id) cancelEdit()
    await remove(id)
    flash('Removed')
  }

  async function handleAdd() {
    const name = newName.trim()
    if (!name || !/[a-z0-9]/i.test(name)) {
      flash('Enter a real name (not just -)')
      return
    }
    const created = await add(name)
    if (!created) {
      flash('Could not add that name')
      return
    }
    setNewName('')
    flash('Added')
  }

  return (
    <section className="surface space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users size={16} className="text-[var(--accent-strong)]" />
            <h2 className="font-semibold">Saved customers</h2>
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Names used for autocomplete — edit or remove anytime
          </p>
        </div>
        <div className="chip bg-[var(--bg-soft)] text-[var(--ink)]">
          {customers.length} user{customers.length === 1 ? '' : 's'}
        </div>
      </div>

      <div className="relative">
        <Search
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 z-[1] -translate-y-1/2 text-[var(--muted)]"
        />
        <input
          className="field !pl-11"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search customers…"
          autoComplete="off"
        />
      </div>

      <div className="flex gap-2">
        <input
          className="field"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add customer name"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void handleAdd()
            }
          }}
        />
        <button type="button" className="btn btn-ghost shrink-0" onClick={() => void handleAdd()}>
          <Plus size={16} />
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--muted)]">Loading customers…</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          {customers.length === 0 ? 'No saved customers yet.' : 'No match for that search.'}
        </p>
      ) : (
        <div className="max-h-80 space-y-2 overflow-y-auto">
          {filtered.map((customer) => {
            const editing = editingId === customer.id
            return (
              <div
                key={customer.id}
                className="rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
              >
                {editing ? (
                  <div className="space-y-2">
                    <input
                      className="field"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          void saveEdit()
                        }
                        if (e.key === 'Escape') cancelEdit()
                      }}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-primary px-3 py-2 text-sm"
                        onClick={() => void saveEdit()}
                      >
                        Save name
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost px-3 py-2 text-sm"
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold">{customer.name}</div>
                      <div className="text-xs text-[var(--muted)]">
                        Last visit{' '}
                        {customer.lastVisitAt
                          ? format(customer.lastVisitAt, 'dd MMM yyyy')
                          : '—'}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        className="btn btn-ghost p-2"
                        onClick={() => startEdit(customer.id, customer.name)}
                        aria-label={`Edit ${customer.name}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost p-2 text-red-600"
                        onClick={() => void handleRemove(customer.id, customer.name)}
                        aria-label={`Remove ${customer.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {message && <p className="text-sm text-[var(--ok)]">{message}</p>}
    </section>
  )
}
