import type { PersonPatch } from '@kintree/core'
import type { SupabaseClient } from '@supabase/supabase-js'
import { dateFrom, mapError, type Outcome } from './cloudStore.ts'
import { formatPartialDate } from './format.ts'

// Lịch sử thay đổi của một cuốn (change audit-log): đọc qua RPC `tree_history` (chỉ quản trị) và diễn giải từng dòng.

export type HistoryKind = 'add' | 'edit' | 'remove' | 'restore'
type Row = Record<string, unknown>
export type HistoryEntry = {
  id: number
  tx: number
  table: 'persons' | 'parent_child' | 'marriages' | 'trees'
  action: 'INSERT' | 'UPDATE' | 'DELETE'
  old: Row | null
  new: Row | null
  actor: string | null
  actorEmail: string | null
  at: string
}
export type HistoryFilter = { personId?: string; kind?: HistoryKind; actor?: string; from?: string; to?: string }

export const PAGE_SIZE = 50

export function historyStore(client: SupabaseClient) {
  return {
    list: async (treeId: string, f: HistoryFilter, before?: number): Promise<Outcome<HistoryEntry[]>> => {
      try {
        const { data, error } = await client.rpc('tree_history', {
          p_tree: treeId,
          p_person: f.personId ?? null,
          p_kind: f.kind ?? null,
          p_actor: f.actor ?? null,
          p_from: f.from || null,
          p_to: f.to || null,
          p_before: before ?? null,
          p_limit: PAGE_SIZE,
        })
        if (error) return { ok: false, error: mapError(error, 'LOAD_FAILED') }
        const rows = (data ?? []) as (Omit<HistoryEntry, 'table' | 'actorEmail'> & { table_name: HistoryEntry['table']; actor_email: string | null })[]
        return { ok: true, value: rows.map(({ table_name, actor_email, ...r }) => ({ ...r, table: table_name, actorEmail: actor_email })) }
      } catch (e) {
        return { ok: false, error: mapError({ message: e instanceof Error ? e.message : 'network' }, 'LOAD_FAILED') }
      }
    },
  }
}
export type HistoryStore = ReturnType<typeof historyStore>

export type Change = { label: string; from: string; to: string }
export type Described = { title: string; changes: Change[]; kind: HistoryKind; personId?: string; restore?: PersonPatch }

const GENDER: Record<string, string> = { male: 'Nam', female: 'Nữ', unknown: 'Chưa rõ' }
const CHILD_KIND: Record<string, string> = { biological: 'ruột', adopted: 'nuôi', step: 'riêng' }
const REGION: Record<string, string> = { north: 'Miền Bắc', central: 'Miền Trung', south: 'Miền Nam' }
const TEXT: [column: string, label: string, key: 'fullName' | 'birthPlace' | 'burialPlace' | 'biography' | 'note'][] = [
  ['full_name', 'Họ tên', 'fullName'],
  ['birth_place', 'Nơi sinh', 'birthPlace'],
  ['burial_place', 'Nơi an táng', 'burialPlace'],
  ['biography', 'Tiểu sử', 'biography'],
  ['note', 'Ghi chú', 'note'],
]

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v))
const dateOf = (r: Row, x: 'birth' | 'death') =>
  dateFrom(r[`${x}_year`] as number | null, r[`${x}_month`] as number | null, r[`${x}_day`] as number | null, !!r[`${x}_lunar`], !!r[`${x}_leap`])

/** Diễn giải một dòng nhật ký; `nameOf` trả tên người theo mã (kể cả người đã gỡ). */
export function describeEntry(e: HistoryEntry, nameOf: (id: string) => string): Described {
  const row = (e.new ?? e.old)!
  const was = e.old?.removed_at
  const is = e.new?.removed_at
  const kind: HistoryKind = e.action === 'INSERT' ? 'add' : e.action === 'DELETE' || (!was && is) ? 'remove' : was && !is ? 'restore' : 'edit'
  const verb = { add: 'Thêm', edit: 'Sửa', remove: 'Gỡ', restore: 'Khôi phục' }[kind]

  if (e.table === 'parent_child') {
    const parent = nameOf(str(row.parent_id))
    const child = nameOf(str(row.child_id))
    return { kind, title: `${verb} quan hệ ${row.role === 'father' ? 'cha' : 'mẹ'} ${CHILD_KIND[str(row.kind)] ?? ''}: ${parent} → ${child}`, changes: [], personId: str(row.child_id) }
  }
  if (e.table === 'marriages') {
    const changes = kind === 'edit' ? [{ label: 'Thứ tự', from: str(e.old?.wife_order), to: str(e.new?.wife_order) }] : []
    return { kind, title: `${verb} quan hệ vợ chồng: ${nameOf(str(row.husband_id))} và ${nameOf(str(row.wife_id))}`, changes, personId: str(row.husband_id) }
  }
  if (e.table === 'trees') {
    const changes: Change[] = []
    if (e.old && e.new) {
      if (e.old.name !== e.new.name) changes.push({ label: 'Tên cuốn', from: str(e.old.name), to: str(e.new.name) })
      if (e.old.region !== e.new.region) changes.push({ label: 'Vùng miền', from: REGION[str(e.old.region)] ?? '', to: REGION[str(e.new.region)] ?? '' })
      if (e.old.description !== e.new.description) changes.push({ label: 'Mô tả', from: str(e.old.description), to: str(e.new.description) })
    }
    return { kind, title: 'Sửa thông tin cuốn', changes }
  }

  const personId = str(row.id)
  const title = `${verb} người: ${str(row.full_name)}`
  if (kind !== 'edit' || !e.old || !e.new) return { kind, title, changes: [], personId }
  const changes: Change[] = []
  const restore: PersonPatch = {}
  for (const [column, label, key] of TEXT) {
    if (str(e.old[column]) === str(e.new[column])) continue
    changes.push({ label, from: str(e.old[column]), to: str(e.new[column]) })
    restore[key] = str(e.old[column])
  }
  if (e.old.gender !== e.new.gender) {
    changes.push({ label: 'Giới tính', from: GENDER[str(e.old.gender)] ?? '', to: GENDER[str(e.new.gender)] ?? '' })
    restore.gender = e.old.gender as PersonPatch['gender']
  }
  for (const [x, label] of [['birth', 'Ngày sinh'], ['death', 'Ngày mất']] as const) {
    const from = dateOf(e.old, x)
    const to = dateOf(e.new, x)
    if (formatPartialDate(from) === formatPartialDate(to)) continue
    changes.push({ label, from: formatPartialDate(from), to: formatPartialDate(to) })
    restore[x] = from ?? null
  }
  if (e.old.sibling_order !== e.new.sibling_order) changes.push({ label: 'Thứ tự anh chị em', from: str(e.old.sibling_order), to: str(e.new.sibling_order) })
  return { kind, title, changes, personId, ...(Object.keys(restore).length ? { restore } : {}) }
}
