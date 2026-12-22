import { describe, expect, it } from 'vitest';
import { exportGedcom, importGedcom } from '../src/gedcom.ts';
import { posterSvg } from '../src/poster.ts';
import { activeView, addChild, removeBranch, updatePerson, type TreeDoc } from '../src/tree/index.ts';
import { counter, ok, sample } from './tree/helpers.ts';

const meta = { id: 't', name: 'Nhập', region: 'north' as const };

/** So hai cuốn theo tên thay cho mã (mã đổi khi nhập). */
function shape(doc: TreeDoc) {
  const v = activeView(doc);
  const name = new Map(v.persons.map((p) => [p.id, p.fullName]));
  return {
    persons: v.persons.map(({ id: _i, ...p }) => p).sort((a, b) => a.fullName.localeCompare(b.fullName)),
    parents: v.parents.map((l) => `${name.get(l.parentId)}>${name.get(l.childId)}:${l.role}:${l.kind}`).sort(),
    marriages: v.marriages.map((m) => `${name.get(m.husbandId)}+${name.get(m.wifeId)}:${m.wifeOrder}`).sort(),
  };
}

function rich(): TreeDoc {
  const s = sample();
  let doc = s.doc;
  doc = ok(updatePerson(doc, s.ids.cha!, {
    birth: { year: 1950, month: 3, day: 5, lunar: false },
    death: { year: 2025, month: 6, day: 10, lunar: true, leap: true },
    birthPlace: 'Hà Nam', burialPlace: 'Nghĩa trang làng', biography: `Dòng một\nDòng hai ${'dài '.repeat(100)}`.trim(), note: 'Ghi chú',
  })).doc;
  doc = ok(addChild(doc, { parentId: s.ids.chu!, person: { fullName: 'Con Nuôi', gender: 'female' }, kind: 'adopted' }, counter())).doc;
  return doc;
}

describe('GEDCOM', () => {
  it('xuất rồi nhập lại không mất trường nào, giữ con nuôi', () => {
    const doc = rich();
    const r = importGedcom(exportGedcom(doc), meta, counter());
    if (!r.ok) throw new Error(r.error);
    expect(r.warnings).toEqual([]);
    expect(shape(r.doc)).toEqual(shape(doc));
  });

  it('người đã gỡ không xuất', () => {
    const s = sample();
    const doc = ok(removeBranch(s.doc, s.ids.cha!, '2026-12-22', counter())).doc;
    expect(exportGedcom(doc)).not.toContain('Cháu');
  });

  it('tệp của phần mềm khác: chọn thuỷ tổ, dâu rể, bỏ người không nối được', () => {
    const src = [
      '0 HEAD', '1 CHAR UTF-8',
      '0 @I1@ INDI', '1 NAME John /Smith/', '1 SEX M', '1 BIRT', '2 DATE ABT 3 FEB 1900',
      '0 @I2@ INDI', '1 NAME Mary /Jones/', '1 SEX F',
      '0 @I3@ INDI', '1 NAME Anne /Smith/', '1 SEX F', '1 DEAT', '2 DATE 1999',
      '0 @I4@ INDI', '1 NAME Stranger',
      '0 @F1@ FAM', '1 HUSB @I1@', '1 WIFE @I2@', '1 CHIL @I3@',
      '0 TRLR',
    ].join('\r\n');
    const r = importGedcom(src, meta, counter());
    if (!r.ok) throw new Error(r.error);
    const by = new Map(r.doc.persons.map((p) => [p.fullName, p]));
    expect(by.get('John Smith')).toMatchObject({ isRoot: true, birth: { year: 1900, month: 2, day: 3, lunar: false } });
    expect(by.get('Mary Jones')).toMatchObject({ isOutsider: true });
    expect(by.get('Anne Smith')?.death).toEqual({ year: 1999, lunar: false });
    expect(r.doc.parents).toHaveLength(2);
    expect(r.skipped).toBe(1);
  });

  it('tệp không phải GEDCOM hoặc không có người', () => {
    expect(importGedcom('xin chào', meta, counter())).toEqual({ ok: false, error: 'CORRUPT' });
    expect(importGedcom('0 HEAD\n0 TRLR', meta, counter())).toEqual({ ok: false, error: 'NO_PEOPLE' });
  });
});

describe('poster', () => {
  it('có mọi người, tiêu đề, và thoát ký tự đặc biệt', () => {
    const s = sample();
    const doc = ok(updatePerson(s.doc, s.ids.cha!, { fullName: 'A <b> & "C"' })).doc;
    const p = posterSvg(doc);
    expect(p.count).toBe(activeView(doc).persons.length);
    expect(p.svg).not.toContain('<b>');
    expect(p.svg).toContain('Chi trưởng');
    expect(p.width).toBeGreaterThan(0);
  });

  it('chỉ một nhánh', () => {
    const s = sample();
    expect(posterSvg(s.doc, { focusId: s.ids.cha! }).count).toBeLessThan(posterSvg(s.doc).count);
  });
});
