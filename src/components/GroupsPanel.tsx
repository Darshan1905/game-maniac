import { useMemo } from 'react'
import { compareSortKeys, sortKeyForGroup } from '../lib/time'
import type { GroupBundle, Session } from '../types'
import { GroupEntryCard } from './GroupEntryCard'

function scoreGroup(group: GroupBundle, q: string) {
  const name = (group.name || '').toLowerCase()
  const friends = (group.friends || '').toLowerCase()
  const consoles = group.sessions.map((s) => (s.console || '').toLowerCase()).join(' ')
  if (name === q) return 300
  if (name.startsWith(q)) return 200
  if (name.includes(q)) return 100
  if (friends.includes(q)) return 50
  if (consoles.includes(q)) return 10
  return 0
}

export function GroupsPanel({
  groups,
  now,
  search = '',
  onEdit,
  onDelete,
  onEndSession,
  onPauseSession,
  onResumeSession,
  onCollectPayment,
}: {
  groups: GroupBundle[]
  now?: Date
  search?: string
  onEdit: (group: GroupBundle) => void
  onDelete: (group: GroupBundle) => void
  onEndSession?: (session: Session) => void
  onPauseSession?: (session: Session) => void
  onResumeSession?: (session: Session) => void
  onCollectPayment?: (group: GroupBundle) => void
}) {
  const sorted = useMemo(() => {
    const stamp = now || new Date(0)
    const q = search.trim().toLowerCase()
    const list = q
      ? groups
          .map((group) => ({ group, score: scoreGroup(group, q) }))
          .filter((row) => row.score > 0)
          .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score
            return compareSortKeys(
              sortKeyForGroup(a.group.sessions, stamp, a.group.sessions[0]?.createdAt || 0),
              sortKeyForGroup(b.group.sessions, stamp, b.group.sessions[0]?.createdAt || 0),
            )
          })
          .map((row) => row.group)
      : [...groups].sort((a, b) =>
          compareSortKeys(
            sortKeyForGroup(a.sessions, stamp, a.sessions[0]?.createdAt || 0),
            sortKeyForGroup(b.sessions, stamp, b.sessions[0]?.createdAt || 0),
          ),
        )
    return list
  }, [groups, now, search])

  return (
    <div className="space-y-3">
      {groups.length === 0 && (
        <div className="surface rise px-4 py-10 text-center">
          <p className="text-lg font-semibold">No groups yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Tap + and choose <strong>Group</strong>, or add a system on a solo entry
          </p>
        </div>
      )}

      {groups.length > 0 && sorted.length === 0 && search.trim() && (
        <div className="surface rise px-4 py-10 text-center">
          <p className="text-lg font-semibold">No matching groups</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Try another name, or clear search</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((group) => (
          <GroupEntryCard
            key={group.groupId}
            group={group}
            now={now}
            onEdit={() => onEdit(group)}
            onDelete={() => onDelete(group)}
            onEndSession={onEndSession}
            onPauseSession={onPauseSession}
            onResumeSession={onResumeSession}
            onCollectPayment={onCollectPayment ? () => onCollectPayment(group) : undefined}
          />
        ))}
      </div>
    </div>
  )
}
