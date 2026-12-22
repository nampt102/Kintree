// Nhập và xuất GEDCOM 5.5.1 (change export-poster-gedcom, F13). Hàm thuần.
// Phần GEDCOM không diễn tả được (âm lịch, dâu rể, thuỷ tổ, thứ tự) ghi bằng thẻ riêng `_KT…` để xuất rồi nhập lại không mất.
import { isValidPartialDate, type PartialDate } from './dates.ts';
import { checkMarriage, checkParentLink, type ChildKind, type Gender, type ParentRole } from './integrity.ts';
import type { NewId, Region, TreeDoc, TreeMarriage, TreeParentLink, TreePerson } from './tree/model.ts';
import { activeView, toTreeData } from './tree/queries.ts';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Ghi một giá trị dài hoặc nhiều dòng bằng CONT (xuống dòng) và CONC (nối tiếp). */
function pushText(out: string[], level: number, tag: string, value: string) {
  value.split(/\r\n|\r|\n/).forEach((line, i) => {
    const chars = Array.from(line);
    out.push(`${i === 0 ? level : level + 1} ${i === 0 ? tag : 'CONT'} ${chars.slice(0, 200).join('')}`);
    for (let j = 200; j < chars.length; j += 200) out.push(`${level + 1} CONC ${chars.slice(j, j + 200).join('')}`);
  });
}

function pushDate(out: string[], d: PartialDate) {
  if (d.lunar) out.push(`2 DATE (${[d.day, d.month, d.year].filter((x) => x !== undefined).join('/')} âm lịch${d.leap ? ' nhuận' : ''})`);
  else out.push(`2 DATE ${[d.day, d.month ? MONTHS[d.month - 1] : undefined, d.year].filter((x) => x !== undefined).join(' ')}`);
  out.push(`2 _KTDATE ${d.year}|${d.month ?? ''}|${d.day ?? ''}|${d.lunar ? 1 : 0}|${d.leap ? 1 : 0}`);
}

export function exportGedcom(doc: TreeDoc): string {
  const v = activeView(doc);
  const ref = new Map(v.persons.map((p, i) => [p.id, `@I${i + 1}@`]));

  type Fam = { father?: string; mother?: string; marriage?: TreeMarriage; children: string[] };
  const fams = new Map<string, Fam>();
  const fam = (father?: string, mother?: string) => {
    const key = `${father ?? ''}|${mother ?? ''}`;
    let f = fams.get(key);
    if (!f) fams.set(key, (f = { ...(father ? { father } : {}), ...(mother ? { mother } : {}), children: [] }));
    return f;
  };
  for (const m of v.marriages) fam(m.husbandId, m.wifeId).marriage = m;
  // Mỗi loại quan hệ (ruột, nuôi, riêng) của một người con là một gia đình gốc (FAMC).
  const famc = new Map<string, { fam: Fam; kind: ChildKind }[]>();
  for (const p of v.persons) {
    for (const kind of ['biological', 'adopted', 'step'] as const) {
      const links = v.parents.filter((l) => l.childId === p.id && l.kind === kind);
      if (!links.length) continue;
      const f = fam(links.find((l) => l.role === 'father')?.parentId, links.find((l) => l.role === 'mother')?.parentId);
      f.children.push(p.id);
      famc.set(p.id, [...(famc.get(p.id) ?? []), { fam: f, kind }]);
    }
  }
  const famList = [...fams.values()];
  const famRef = new Map(famList.map((f, i) => [f, `@F${i + 1}@`]));
  const order = new Map(v.persons.map((p) => [p.id, p.siblingOrder]));

  const out = ['0 HEAD', '1 SOUR KINTREE', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8'];
  pushText(out, 1, 'NOTE', doc.meta.name);
  for (const p of v.persons) {
    out.push(`0 ${ref.get(p.id)} INDI`);
    const [surname, ...rest] = p.fullName.split(' ');
    out.push(`1 NAME /${surname}/${rest.length ? ` ${rest.join(' ')}` : ''}`);
    out.push(`1 SEX ${p.gender === 'male' ? 'M' : p.gender === 'female' ? 'F' : 'U'}`);
    for (const [tag, date, place] of [['BIRT', p.birth, p.birthPlace], ['DEAT', p.death, undefined]] as const) {
      if (!date && !place) continue;
      out.push(`1 ${tag}`);
      if (date) pushDate(out, date);
      if (place) pushText(out, 2, 'PLAC', place);
    }
    if (p.burialPlace) {
      out.push('1 BURI');
      pushText(out, 2, 'PLAC', p.burialPlace);
    }
    if (p.note) pushText(out, 1, 'NOTE', p.note);
    if (p.biography) pushText(out, 1, '_KTBIO', p.biography);
    if (p.isRoot) out.push('1 _KTROOT Y');
    out.push(`1 _KTOUT ${p.isOutsider ? 'Y' : 'N'}`);
    out.push(`1 _KTORDER ${p.siblingOrder}`);
    for (const c of famc.get(p.id) ?? []) {
      out.push(`1 FAMC ${famRef.get(c.fam)}`);
      out.push(`2 PEDI ${c.kind === 'biological' ? 'birth' : c.kind === 'adopted' ? 'adopted' : 'foster'}`);
    }
    for (const f of famList) if (f.father === p.id || f.mother === p.id) out.push(`1 FAMS ${famRef.get(f)}`);
  }
  for (const f of famList) {
    out.push(`0 ${famRef.get(f)} FAM`);
    if (f.father) out.push(`1 HUSB ${ref.get(f.father)}`);
    if (f.mother) out.push(`1 WIFE ${ref.get(f.mother)}`);
    if (f.marriage) out.push(`1 _KTORDER ${f.marriage.wifeOrder}`);
    else out.push('1 _KTNOMARR Y');
    for (const c of [...f.children].sort((a, b) => order.get(a)! - order.get(b)!)) out.push(`1 CHIL ${ref.get(c)}`);
  }
  out.push('0 TRLR');
  return out.join('\n') + '\n';
}

// ---------- Nhập ----------

type Node = { tag: string; value: string; id?: string; children: Node[] };

function parse(text: string): Node[] {
  const roots: Node[] = [];
  const stack: Node[] = [];
  for (const line of text.replace(/^﻿/, '').split(/\r\n|\r|\n/)) {
    const m = /^\s*(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?: (.*))?$/.exec(line);
    if (!m) continue;
    const level = Number(m[1]);
    const node: Node = { tag: m[3]!.toUpperCase(), value: m[4] ?? '', ...(m[2] ? { id: m[2] } : {}), children: [] };
    if (level === 0) roots.push(node);
    else stack[level - 1]?.children.push(node);
    stack.length = level;
    stack[level] = node;
  }
  return roots;
}

const child = (n: Node | undefined, tag: string) => n?.children.find((c) => c.tag === tag);
const text = (n: Node | undefined): string =>
  n ? n.children.reduce((s, c) => (c.tag === 'CONT' ? `${s}\n${c.value}` : c.tag === 'CONC' ? s + c.value : s), n.value) : '';

function parseDate(event: Node | undefined): PartialDate | undefined {
  const own = child(event, '_KTDATE')?.value;
  if (own) {
    const [y, m, d, lunar, leap] = own.split('|');
    return { year: Number(y), ...(m ? { month: Number(m) } : {}), ...(d ? { day: Number(d) } : {}), lunar: lunar === '1', ...(leap === '1' ? { leap: true } : {}) };
  }
  const words = (child(event, 'DATE')?.value ?? '').toUpperCase().replace(/\(.*\)/, '').split(/\s+/).filter((w) => w && !['ABT', 'EST', 'CAL', 'BEF', 'AFT', '@#DGREGORIAN@'].includes(w));
  const year = Number(words.at(-1));
  if (!words.length || !Number.isInteger(year)) return undefined;
  const month = MONTHS.indexOf(words.at(-2) ?? '') + 1;
  const day = month ? Number(words.at(-3)) : NaN;
  return { year, ...(month ? { month } : {}), ...(Number.isInteger(day) ? { day } : {}), lunar: false };
}

export type GedcomImport =
  | { ok: true; doc: TreeDoc; warnings: string[]; skipped: number }
  | { ok: false; error: 'CORRUPT' | 'NO_PEOPLE' };

/** Dựng một cuốn từ GEDCOM. Gia phả có một thuỷ tổ: chỉ nhập người nối được với thuỷ tổ (con cháu và vợ/chồng). */
export function importGedcom(source: string, meta: { id: string; name: string; region: Region }, newId: NewId): GedcomImport {
  const records = parse(source);
  if (records[0]?.tag !== 'HEAD') return { ok: false, error: 'CORRUPT' };
  const warnings: string[] = [];
  if (/ANSEL/i.test(child(records[0], 'CHAR')?.value ?? '')) warnings.push('Tệp dùng bảng mã ANSEL, chữ có dấu có thể sai. Hãy xuất lại bằng UTF-8.');

  type Indi = { person: TreePerson; node: Node; out?: boolean; order?: number };
  const indis = new Map<string, Indi>();
  for (const r of records) {
    if (r.tag !== 'INDI' || !r.id) continue;
    const name = text(child(r, 'NAME')).replace(/\//g, ' ').replace(/\s+/g, ' ').trim() || 'Chưa rõ tên';
    const sex = child(r, 'SEX')?.value.trim().toUpperCase();
    const gender: Gender = sex === 'M' ? 'male' : sex === 'F' ? 'female' : 'unknown';
    const person: TreePerson = { id: newId(), fullName: name, gender, isOutsider: false, isRoot: false, siblingOrder: 1 };
    for (const [key, tag] of [['birth', 'BIRT'], ['death', 'DEAT']] as const) {
      const d = parseDate(child(r, tag));
      if (!d) continue;
      if (isValidPartialDate(d)) person[key] = d;
      else warnings.push(`${name}: bỏ ngày ${key === 'birth' ? 'sinh' : 'mất'} không hợp lệ.`);
    }
    const birthPlace = text(child(child(r, 'BIRT'), 'PLAC'));
    const burialPlace = text(child(child(r, 'BURI'), 'PLAC'));
    const note = r.children.filter((c) => c.tag === 'NOTE' && !c.value.startsWith('@')).map(text).join('\n');
    const biography = text(child(r, '_KTBIO'));
    if (birthPlace) person.birthPlace = birthPlace;
    if (burialPlace) person.burialPlace = burialPlace;
    if (note) person.note = note;
    if (biography) person.biography = biography;
    const out = child(r, '_KTOUT')?.value;
    const order = Number(child(r, '_KTORDER')?.value);
    indis.set(r.id, { person, node: r, ...(out ? { out: out === 'Y' } : {}), ...(order ? { order } : {}) });
  }
  if (!indis.size) return { ok: false, error: 'NO_PEOPLE' };

  const links: { parent: string; child: string; role: ParentRole; kind: ChildKind }[] = [];
  const marriages: { husband: string; wife: string; order?: number }[] = [];
  for (const f of records) {
    if (f.tag !== 'FAM') continue;
    const husband = child(f, 'HUSB')?.value;
    const wife = child(f, 'WIFE')?.value;
    if (husband && wife && indis.has(husband) && indis.has(wife) && !child(f, '_KTNOMARR')) {
      const order = Number(child(f, '_KTORDER')?.value);
      marriages.push({ husband, wife, ...(order ? { order } : {}) });
    }
    f.children
      .filter((c) => c.tag === 'CHIL' && indis.has(c.value))
      .forEach((c, i) => {
        const me = indis.get(c.value)!;
        const pedi = child(me.node.children.find((x) => x.tag === 'FAMC' && x.value === f.id), 'PEDI')?.value.toLowerCase();
        const kind: ChildKind = pedi === 'adopted' ? 'adopted' : pedi === 'foster' ? 'step' : 'biological';
        me.order ??= i + 1;
        if (husband && indis.has(husband)) links.push({ parent: husband, child: c.value, role: 'father', kind });
        if (wife && indis.has(wife)) links.push({ parent: wife, child: c.value, role: 'mother', kind });
      });
  }
  for (const i of indis.values()) i.person.siblingOrder = i.order ?? 1;

  // Thuỷ tổ: người được đánh dấu, không thì người không có cha mẹ có nhiều con cháu nhất (ưu tiên nam).
  const kids = new Map<string, string[]>();
  for (const l of links) kids.set(l.parent, [...(kids.get(l.parent) ?? []), l.child]);
  const descendants = (id: string, seen = new Set<string>()): Set<string> => {
    for (const k of kids.get(id) ?? []) if (!seen.has(k)) descendants(k, seen.add(k));
    return seen;
  };
  const hasParent = new Set(links.map((l) => l.child));
  const tops = [...indis].filter(([id]) => !hasParent.has(id));
  const score = ([id, i]: [string, Indi]) => descendants(id).size * 2 + (i.person.gender === 'male' ? 1 : 0);
  const root = [...indis].find(([, i]) => child(i.node, '_KTROOT'))?.[0] ?? (tops.length ? tops : [...indis]).sort((a, b) => score(b) - score(a))[0]![0];

  const blood = descendants(root, new Set([root]));
  const keep = new Set(blood);
  for (const m of marriages) {
    if (blood.has(m.husband)) keep.add(m.wife);
    if (blood.has(m.wife)) keep.add(m.husband);
  }
  for (const [id, i] of indis) {
    if (!keep.has(id)) continue;
    i.person.isRoot = id === root;
    i.person.isOutsider = i.out ?? !blood.has(id);
  }

  let doc: TreeDoc = { version: 1, meta, persons: [...keep].map((id) => indis.get(id)!.person), parents: [], marriages: [] };
  const idOf = (ref: string) => indis.get(ref)!.person.id;
  const nameOf = (ref: string) => indis.get(ref)!.person.fullName;
  const orders = new Map<string, number>();
  for (const m of marriages) {
    if (!keep.has(m.husband) || !keep.has(m.wife)) continue;
    const husbandId = idOf(m.husband);
    const wifeId = idOf(m.wife);
    if (doc.marriages.some((x) => x.husbandId === husbandId && x.wifeId === wifeId)) continue;
    const next = (orders.get(husbandId) ?? 0) + 1;
    orders.set(husbandId, next);
    const marriage: TreeMarriage = { id: newId(), husbandId, wifeId, wifeOrder: m.order ?? next };
    if (checkMarriage(toTreeData(doc), marriage)) warnings.push(`Bỏ quan hệ vợ chồng ${nameOf(m.husband)} – ${nameOf(m.wife)} (không hợp lệ).`);
    else doc = { ...doc, marriages: [...doc.marriages, marriage] };
  }
  for (const l of links) {
    if (!keep.has(l.parent) || !keep.has(l.child)) continue;
    const link: TreeParentLink = { parentId: idOf(l.parent), childId: idOf(l.child), role: l.role, kind: l.kind };
    const bad = doc.parents.some((x) => x.parentId === link.parentId && x.childId === link.childId) || checkParentLink(toTreeData(doc), link);
    if (bad) warnings.push(`Bỏ quan hệ cha mẹ ${nameOf(l.parent)} → ${nameOf(l.child)} (trùng hoặc không hợp lệ).`);
    else doc = { ...doc, parents: [...doc.parents, link] };
  }
  const skipped = indis.size - keep.size;
  if (skipped) warnings.push(`${skipped} người không nối được với thuỷ tổ (${indis.get(root)!.person.fullName}) nên không nhập.`);
  return { ok: true, doc, warnings, skipped };
}
