import { exportGedcom, serialize, type Poster, type TreeDoc } from '@kintree/core'

/** Tên cuốn không dấu, dùng đặt tên tệp. */
export function fileSlug(doc: TreeDoc): string {
  const slug = doc.meta.name
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || 'gia-pha'
}

/** Tên tệp bản sao: ten-cuon-gia-pha-2026-10-26.json */
export const backupFileName = (doc: TreeDoc, date = new Date()): string => `${fileSlug(doc)}-${date.toISOString().slice(0, 10)}.json`

export function download(fileName: string, text: string, type = 'application/json'): void {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

/** Tải bản sao JSON (gồm cả người đã gỡ) về máy. */
export const downloadBackup = (doc: TreeDoc): void => download(backupFileName(doc), serialize(doc))

export const downloadGedcom = (doc: TreeDoc): void => download(`${fileSlug(doc)}.ged`, exportGedcom(doc), 'text/vnd.familysearch.gedcom')

/** Mở hộp in của trình duyệt với đúng một trang khổ `paper`, xoay theo hình dáng cây. */
export function printSvg(poster: Poster, paper: string): void {
  const frame = document.createElement('iframe')
  frame.title = 'Bản in poster'
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  const orientation = poster.width >= poster.height ? 'landscape' : 'portrait'
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><style>@page{size:${paper} ${orientation};margin:8mm}html,body{margin:0;height:100%}svg{display:block;width:100%;height:100%}</style>${poster.svg}`
  frame.onload = () => {
    frame.contentWindow!.addEventListener('afterprint', () => frame.remove())
    frame.contentWindow!.print()
  }
  document.querySelector('iframe[title="Bản in poster"]')?.remove()
  document.body.append(frame)
}
