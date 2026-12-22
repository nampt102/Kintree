import { describe, expect, it } from 'vitest';
import { activeView, addChild, removeBranch, removedGroups, removePerson, restoreRemoval } from '../../src/tree/index.ts';
import { err, ok, sample } from './helpers.ts';

const now = '2026-12-22T00:00:00.000Z';

describe('khôi phục người đã gỡ', () => {
  it('gỡ cả nhánh rồi khôi phục: cây y như cũ', () => {
    const { doc, ids } = sample();
    let n = 0;
    const removed = ok(removeBranch(doc, ids.cha!, now, () => `r${++n}`)).doc;
    const groups = removedGroups(removed);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.persons.map((p) => p.id)).toContain(ids.cha);
    const back = ok(restoreRemoval(removed, groups[0]!.removalId));
    expect(back.doc).toEqual(doc);
    expect(activeView(back.doc).persons).toHaveLength(activeView(doc).persons.length);
  });

  it('cha đã bị gỡ sau đó: khôi phục con bị từ chối', () => {
    const s = sample();
    let n = 0;
    const id = () => `r${++n}`;
    let doc = s.doc;
    const child = ok(addChild(doc, { parentId: s.ids.chu!, person: { fullName: 'Con Chú', gender: 'male' }, kind: 'biological' }, id));
    doc = ok(removePerson(child.doc, child.id, now, id)).doc;
    const first = removedGroups(doc)[0]!.removalId;
    doc = ok(removePerson(doc, s.ids.chu!, '2026-12-23T00:00:00.000Z', id)).doc;
    expect(err(restoreRemoval(doc, first))).toBe('RESTORE_CONFLICT');
    // Khôi phục cha trước thì khôi phục con được.
    const second = removedGroups(doc)[0]!.removalId;
    doc = ok(restoreRemoval(doc, second)).doc;
    expect(ok(restoreRemoval(doc, first)).count).toBe(1);
  });

  it('mã lần gỡ không có: NOT_FOUND', () => {
    expect(err(restoreRemoval(sample().doc, 'x'))).toBe('NOT_FOUND');
  });
});
