import { describe, expect, it } from 'vitest'
import { describeEntry, type HistoryEntry } from './history.ts'

const names = (id: string) => ({ p1: 'Cha', p2: 'Con' })[id] ?? 'Người đã xoá'
const person = { id: 'p2', full_name: 'Con', gender: 'male', birth_year: 1990, birth_month: null, birth_day: null, birth_lunar: false, birth_leap: false, death_year: null, removed_at: null, note: null }
const entry = (over: Partial<HistoryEntry>): HistoryEntry => ({ id: 1, tx: 1, table: 'persons', action: 'UPDATE', old: person, new: person, actor: 'u', actorEmail: 'a@x', at: '2026-12-22T00:00:00Z', ...over })

describe('describeEntry', () => {
  it('sửa hồ sơ: nêu từng trường và giá trị để khôi phục', () => {
    const d = describeEntry(entry({ new: { ...person, full_name: 'Con Mới', birth_year: 1991, death_year: 2020, death_lunar: false } }), names)
    expect(d.title).toBe('Sửa người: Con Mới')
    expect(d.changes.map((c) => c.label)).toEqual(['Họ tên', 'Ngày sinh', 'Ngày mất'])
    expect(d.restore).toEqual({ fullName: 'Con', birth: { year: 1990, lunar: false }, death: null })
  })

  it('gỡ, khôi phục, thêm', () => {
    const removed = { ...person, removed_at: '2026-12-22T00:00:00Z' }
    expect(describeEntry(entry({ new: removed }), names).title).toBe('Gỡ người: Con')
    expect(describeEntry(entry({ old: removed }), names).kind).toBe('restore')
    expect(describeEntry(entry({ action: 'INSERT', old: null }), names).title).toBe('Thêm người: Con')
  })

  it('quan hệ cha con và vợ chồng ghi tên hai bên', () => {
    const link = { parent_id: 'p1', child_id: 'p2', role: 'father', kind: 'adopted', removed_at: null }
    expect(describeEntry(entry({ table: 'parent_child', action: 'INSERT', old: null, new: link }), names).title).toBe('Thêm quan hệ cha nuôi: Cha → Con')
    const marriage = { husband_id: 'p1', wife_id: 'zz', wife_order: 1, removed_at: null }
    expect(describeEntry(entry({ table: 'marriages', action: 'INSERT', old: null, new: marriage }), names).title).toBe('Thêm quan hệ vợ chồng: Cha và Người đã xoá')
  })
})
