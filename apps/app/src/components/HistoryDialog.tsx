import { findPerson, removedGroups, restoreRemoval, updatePerson, type TreeDoc } from '@kintree/core'
import { RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { describeEntry, PAGE_SIZE, type HistoryEntry, type HistoryFilter, type HistoryKind, type HistoryStore } from '../lib/history.ts'
import { messageFor } from '../lib/messages.ts'
import { Button, Dialog, ErrorText, Segmented, SelectField, TextField, useToast } from '../ui/index.ts'
import type { EditFn } from './ActionDialogs.tsx'
import { PersonPicker } from './Kinship.tsx'

// Lịch sử thay đổi và người đã gỡ của một cuốn; chỉ quản trị mở được (change audit-log).

const when = (iso: string) => new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
const KINDS: { value: string; label: string }[] = [
  { value: '', label: 'Mọi việc' },
  { value: 'add', label: 'Thêm' },
  { value: 'edit', label: 'Sửa' },
  { value: 'remove', label: 'Gỡ' },
  { value: 'restore', label: 'Khôi phục' },
]

export function HistoryDialog({ doc, store, edit, onClose }: { doc: TreeDoc; store: HistoryStore; edit: EditFn; onClose: () => void }) {
  const toast = useToast()
  const [tab, setTab] = useState<'log' | 'removed'>('log')
  const [filter, setFilter] = useState<HistoryFilter>({})
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null)
  const [more, setMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Người từng sửa đã thấy trong danh sách (để lọc). */
  const [actors, setActors] = useState<Map<string, string>>(new Map())

  const load = useCallback(
    async (before?: number) => {
      const r = await store.list(doc.meta.id, filter, before)
      if (!r.ok) return setError(messageFor(r.error))
      setError(null)
      setEntries((old) => (before && old ? [...old, ...r.value] : r.value))
      setMore(r.value.length === PAGE_SIZE)
      setActors((old) => new Map([...old, ...r.value.flatMap((e) => (e.actor ? [[e.actor, e.actorEmail ?? 'Tài khoản đã xoá'] as const] : []))]))
    },
    [store, doc.meta.id, filter],
  )
  useEffect(() => {
    setEntries(null)
    void load()
  }, [load])

  const nameOf = (id: string) => findPerson(doc, id)?.fullName ?? 'Người không còn'
  const patch = (next: Partial<HistoryFilter>) => setFilter((f) => ({ ...f, ...next }))
  const groups = removedGroups(doc)

  const run = (result: { ok: true } | { ok: false; error: Parameters<typeof messageFor>[0] }, done: string) => toast(result.ok ? done : messageFor(result.error))

  return (
    <Dialog title="Lịch sử thay đổi" subtitle={doc.meta.name} wide onClose={onClose} footer={<Button onClick={onClose}>Đóng</Button>}>
      <div className="space-y-4">
        <Segmented label="Nội dung" value={tab} onChange={setTab} options={[{ value: 'log', label: 'Thay đổi' }, { value: 'removed', label: `Đã gỡ (${groups.length})` }]} />

        {tab === 'removed' ? (
          groups.length === 0 ? (
            <p className="text-ink-muted">Chưa gỡ ai.</p>
          ) : (
            <ul aria-label="Người đã gỡ" className="divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line">
              {groups.map((g) => (
                <li key={g.removalId} className="flex flex-wrap items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{g.persons.map((p) => p.fullName).join(', ')}</p>
                    <p className="text-xs text-ink-muted">Gỡ lúc {when(g.removedAt)}</p>
                  </div>
                  <Button icon={RotateCcw} onClick={() => run(edit((d) => restoreRemoval(d, g.removalId)), 'Đã khôi phục')}>
                    Khôi phục
                  </Button>
                </li>
              ))}
            </ul>
          )
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-2">
              <PersonPicker doc={doc} label="Người" value={filter.personId ?? null} onChange={(id) => patch({ personId: id ?? undefined })} />
              <SelectField label="Loại việc" value={filter.kind ?? ''} onChange={(v) => patch({ kind: (v || undefined) as HistoryKind | undefined })} options={KINDS} />
              <SelectField label="Người sửa" value={filter.actor ?? ''} onChange={(v) => patch({ actor: v || undefined })} options={[{ value: '', label: 'Mọi người' }, ...[...actors].map(([value, label]) => ({ value, label }))]} />
              <div className="grid grid-cols-2 gap-2">
                <TextField label="Từ ngày" type="date" value={filter.from ?? ''} onChange={(e) => patch({ from: e.target.value || undefined })} />
                <TextField label="Đến ngày" type="date" value={filter.to ?? ''} onChange={(e) => patch({ to: e.target.value || undefined })} />
              </div>
            </div>
            {error && <ErrorText>{error}</ErrorText>}
            {!entries ? (
              !error && <p className="text-ink-muted">Đang tải…</p>
            ) : entries.length === 0 ? (
              <p className="text-ink-muted">Không có thay đổi nào khớp.</p>
            ) : (
              <ul aria-label="Danh sách thay đổi" className="divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line">
                {entries.map((e) => {
                  const d = describeEntry(e, nameOf)
                  const canRestore = d.restore && d.personId && findPerson(doc, d.personId) && !findPerson(doc, d.personId)!.removedAt
                  return (
                    <li key={e.id} className="space-y-1 px-3 py-2.5">
                      <p className="font-medium">{d.title}</p>
                      <p className="text-xs text-ink-muted">
                        {when(e.at)} · {e.actorEmail ?? 'Hệ thống'}
                      </p>
                      {d.changes.map((c) => (
                        <p key={c.label} className="break-words text-sm">
                          <span className="text-ink-muted">{c.label}: </span>
                          <span className="line-through">{c.from || 'trống'}</span> → <span className="font-medium">{c.to || 'trống'}</span>
                        </p>
                      ))}
                      {canRestore && (
                        <Button icon={RotateCcw} onClick={() => run(edit((doc2) => updatePerson(doc2, d.personId!, d.restore!)), 'Đã khôi phục giá trị cũ')}>
                          Khôi phục giá trị cũ
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
            <div className="flex gap-2">
              <Button onClick={() => void load()}>Tải lại</Button>
              {more && entries && <Button onClick={() => void load(entries.at(-1)!.id)}>Xem cũ hơn</Button>}
            </div>
          </>
        )}
      </div>
    </Dialog>
  )
}
