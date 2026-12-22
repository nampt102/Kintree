// Khôi phục người đã gỡ (change audit-log, US-7.2). Gỡ chỉ đánh dấu `removedAt` + `removalId` nên khôi phục là bỏ dấu.
import { checkMarriage, checkParentLink } from '../integrity.ts';
import { fail, type Result, type TreeDoc, type TreePerson } from './model.ts';
import { activeView, toTreeData } from './queries.ts';

export type RemovedGroup = { removalId: string; removedAt: string; persons: TreePerson[] };

/** Các lần gỡ còn khôi phục được, mới nhất trước. */
export function removedGroups(doc: TreeDoc): RemovedGroup[] {
  const groups = new Map<string, RemovedGroup>();
  for (const p of doc.persons) {
    if (!p.removedAt || !p.removalId) continue;
    const g = groups.get(p.removalId) ?? { removalId: p.removalId, removedAt: p.removedAt, persons: [] };
    g.persons.push(p);
    groups.set(p.removalId, g);
  }
  return [...groups.values()].sort((a, b) => b.removedAt.localeCompare(a.removedAt));
}

/**
 * Khôi phục mọi người và quan hệ của một lần gỡ. Từ chối (`RESTORE_CONFLICT`) khi cây đã đổi khiến không lắp lại được:
 * cha/mẹ hoặc vợ/chồng mà người ấy gắn vào đang bị gỡ, hoặc chỗ cũ đã có người khác.
 */
export function restoreRemoval(doc: TreeDoc, removalId: string): Result<{ count: number }> {
  const ids = new Set(doc.persons.filter((p) => p.removedAt && p.removalId === removalId).map((p) => p.id));
  if (ids.size === 0) return fail('NOT_FOUND');
  const unmark = <T extends { removedAt?: string; removalId?: string }>(x: T): T => {
    if (x.removalId !== removalId) return x;
    const { removedAt: _a, removalId: _r, ...rest } = x;
    return rest as T;
  };
  const next: TreeDoc = { ...doc, persons: doc.persons.map(unmark), parents: doc.parents.map(unmark), marriages: doc.marriages.map(unmark) };
  const v = activeView(next);

  // Người trở lại phải còn nối vào cây: có ít nhất một cha/mẹ hoặc vợ/chồng đang hiện nếu trước đó có.
  for (const id of ids) {
    const had = doc.parents.some((l) => l.childId === id) || doc.marriages.some((m) => m.husbandId === id || m.wifeId === id);
    const has = v.parents.some((l) => l.childId === id) || v.marriages.some((m) => m.husbandId === id || m.wifeId === id);
    if (had && !has) return fail('RESTORE_CONFLICT');
  }
  const data = toTreeData(v);
  for (const l of v.parents) {
    if (!ids.has(l.childId) && !ids.has(l.parentId)) continue;
    if (checkParentLink({ ...data, parents: data.parents.filter((x) => x.childId !== l.childId || x.parentId !== l.parentId) }, l)) return fail('RESTORE_CONFLICT');
  }
  for (const m of v.marriages) {
    if ((ids.has(m.husbandId) || ids.has(m.wifeId)) && checkMarriage(data, m)) return fail('RESTORE_CONFLICT');
  }
  return { ok: true, count: ids.size, doc: next };
}
