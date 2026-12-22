// Poster cây gia phả dạng SVG (change export-poster-gedcom): vẽ từ cùng bố cục với sơ đồ trên màn hình, in ra PDF vector.
import { computeLayout } from './tree/layout.ts';
import type { TreeDoc, TreePerson } from './tree/model.ts';
import { activeView } from './tree/queries.ts';

export type Poster = { svg: string; width: number; height: number; count: number };

const W = 180;
const H = 72;
const PAD = 40;
const TITLE = 90;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Tên chia tối đa hai dòng, mỗi dòng khoảng 20 chữ; dài hơn thì cắt có dấu "…". */
function lines(name: string): string[] {
  const out = [''];
  for (const word of name.split(' ')) {
    const last = out.at(-1)!;
    if (!last) out[out.length - 1] = word;
    else if (`${last} ${word}`.length <= 20) out[out.length - 1] = `${last} ${word}`;
    else out.push(word);
  }
  return out.length > 2 ? [out[0]!, `${out[1]!.slice(0, 19)}…`] : out;
}

const years = (p: TreePerson) => (p.birth || p.death ? `${p.birth?.year ?? ''} – ${p.death?.year ?? ''}`.trim() : '');

export function posterSvg(doc: TreeDoc, options: { focusId?: string | null; title?: string } = {}): Poster {
  const layout = computeLayout(doc, { cardWidth: W, cardHeight: H, focusId: options.focusId ?? null });
  const persons = new Map(activeView(doc).persons.map((p) => [p.id, p]));
  const nodes = new Map(layout.nodes.map((n) => [n.id, n]));
  const junctions = new Map(layout.junctions.map((j) => [j.id, j]));
  const width = Math.max(layout.width, 600) + PAD * 2 + 80;
  const height = layout.height + PAD * 2 + TITLE;
  const left = PAD + 80;
  const top = PAD + TITLE;

  const out: string[] = [];
  for (const e of layout.edges) {
    const from = nodes.get(e.from);
    const junction = junctions.get(e.from);
    const to = nodes.get(e.to);
    if (!to || (!from && !junction)) continue;
    if (e.type === 'marriage') {
      const [a, b] = from!.x < to.x ? [from!, to] : [to, from!];
      out.push(`<line x1="${a.x + W}" y1="${a.y + H / 2}" x2="${b.x}" y2="${b.y + H / 2}" stroke="#A42F28" stroke-opacity="0.55" stroke-width="1.5"/>`);
    } else {
      const x1 = junction ? junction.x : from!.x + W / 2;
      const y1 = junction ? junction.y : from!.y + H;
      const mid = (y1 + to.y) / 2;
      const dash = e.kind === 'adopted' ? ' stroke-dasharray="6 4"' : e.kind === 'step' ? ' stroke-dasharray="2 3"' : '';
      out.push(`<path d="M${x1} ${y1}V${mid}H${to.x + W / 2}V${to.y}" fill="none" stroke="#8F877C" stroke-width="1.5"${dash}/>`);
    }
  }
  for (const row of layout.rows) out.push(`<text x="-20" y="${row.y + H / 2 + 5}" text-anchor="end" font-size="14" fill="#6B635A">Đời ${row.generation}</text>`);
  for (const n of layout.nodes) {
    const p = persons.get(n.id);
    if (!p) continue;
    const color = p.gender === 'male' ? '#2F5E8C' : p.gender === 'female' ? '#A23F6B' : '#8F877C';
    out.push(`<rect x="${n.x}" y="${n.y}" width="${W}" height="${H}" rx="10" fill="#fff" stroke="${color}" stroke-width="${p.isRoot ? 3 : 1.5}"${p.death ? ' stroke-dasharray="5 3"' : ''}/>`);
    const name = lines(p.fullName);
    const sub = years(p);
    let y = n.y + H / 2 - ((name.length + (sub ? 1 : 0) - 1) * 17) / 2 + 5;
    for (const line of name) {
      out.push(`<text x="${n.x + W / 2}" y="${y}" text-anchor="middle" font-size="14" font-weight="600" fill="#1F1A17">${esc(line)}</text>`);
      y += 17;
    }
    if (sub) out.push(`<text x="${n.x + W / 2}" y="${y}" text-anchor="middle" font-size="12" fill="#6B635A">${esc(sub)}</text>`);
  }
  const title = esc(options.title ?? doc.meta.name);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif">` +
    `<rect width="${width}" height="${height}" fill="#fff"/>` +
    `<text x="${width / 2}" y="${PAD + 36}" text-anchor="middle" font-size="36" font-weight="700" fill="#A42F28">${title}</text>` +
    `<g transform="translate(${left} ${top})">${out.join('')}</g></svg>`;
  return { svg, width, height, count: layout.nodes.length };
}
