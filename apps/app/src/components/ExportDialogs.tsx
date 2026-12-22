import { activeView, importGedcom, posterSvg, type GedcomImport, type TreeDoc } from '@kintree/core'
import { Download, Printer } from 'lucide-react'
import { useState } from 'react'
import { download, fileSlug, printSvg } from '../lib/store.ts'
import { Button, Dialog, ErrorText, SelectField, useToast } from '../ui/index.ts'
import type { EditFn } from './ActionDialogs.tsx'
import { PersonPicker } from './Kinship.tsx'

// Xuất poster PDF/SVG và nhập GEDCOM (change export-poster-gedcom, F13). PDF tạo bằng hộp in của trình duyệt ("Lưu thành PDF").

const PAPERS = ['A4', 'A3', 'A2', 'A1', 'A0'].map((p) => ({ value: p, label: p }))
const MAX_BYTES = 5 * 1024 * 1024

export function PosterDialog({ doc, onClose }: { doc: TreeDoc; onClose: () => void }) {
  const [paper, setPaper] = useState('A3')
  const [focusId, setFocusId] = useState<string | null>(null)
  const make = () => posterSvg(doc, { focusId })
  return (
    <Dialog
      title="Xuất poster cây"
      subtitle={doc.meta.name}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Đóng</Button>
          <span className="flex-1" />
          <Button icon={Download} onClick={() => download(`${fileSlug(doc)}.svg`, make().svg, 'image/svg+xml')}>
            Tải ảnh SVG
          </Button>
          <Button variant="primary" icon={Printer} onClick={() => printSvg(make(), paper)}>
            In hoặc lưu PDF
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-ink-muted">Trong hộp in, chọn máy in là “Lưu thành PDF”. Khổ giấy càng lớn thì chữ càng rõ khi cây nhiều người.</p>
        <SelectField label="Khổ giấy" value={paper} onChange={setPaper} options={PAPERS} />
        <PersonPicker doc={activeView(doc)} label="Chỉ một nhánh, bắt đầu từ (bỏ trống = cả cây)" value={focusId} onChange={setFocusId} />
      </div>
    </Dialog>
  )
}

export function ImportDialog({ doc, edit, onClose }: { doc: TreeDoc; edit: EditFn; onClose: () => void }) {
  const toast = useToast()
  const [result, setResult] = useState<GedcomImport | null>(null)
  const [error, setError] = useState<string | null>(null)

  const read = async (file: File | undefined) => {
    setResult(null)
    setError(null)
    if (!file) return
    if (file.size > MAX_BYTES) return setError('Tệp lớn hơn 5 MB.')
    const r = importGedcom(await file.text(), doc.meta, () => crypto.randomUUID())
    if (!r.ok) return setError(r.error === 'CORRUPT' ? 'Đây không phải tệp GEDCOM.' : 'Tệp không có người nào.')
    setResult(r)
  }

  const apply = () => {
    if (!result?.ok) return
    const add = result.doc
    // Một lần ghi (`apply_tree_changes`): vào trọn hoặc không vào gì.
    const r = edit((d) => ({ ok: true, doc: { ...d, persons: [...d.persons, ...add.persons], parents: [...d.parents, ...add.parents], marriages: [...d.marriages, ...add.marriages] } }))
    if (r.ok) toast(`Đã nhập ${add.persons.length} người`)
    onClose()
  }

  return (
    <Dialog
      title="Nhập từ GEDCOM"
      subtitle={doc.meta.name}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Huỷ</Button>
          <span className="flex-1" />
          <Button variant="primary" disabled={!result?.ok} onClick={apply}>
            Nhập
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="block text-sm font-medium">
          Tệp GEDCOM (.ged, tối đa 5 MB)
          <input type="file" accept=".ged,.gedcom" className="mt-2 block min-h-11 w-full text-sm" onChange={(e) => void read(e.target.files?.[0])} />
        </label>
        {error && <ErrorText>{error}</ErrorText>}
        {result?.ok && (
          <div className="space-y-2 rounded-xl bg-surface-muted p-4 text-sm">
            <p className="font-semibold">
              Sẽ nhập {result.doc.persons.length} người, {result.doc.marriages.length} cặp vợ chồng, {result.doc.parents.length} quan hệ cha mẹ.
            </p>
            {result.warnings.slice(0, 8).map((w, i) => (
              <p key={i} className="text-ink-muted">
                {w}
              </p>
            ))}
            {result.warnings.length > 8 && <p className="text-ink-muted">… và {result.warnings.length - 8} lưu ý khác.</p>}
          </div>
        )}
      </div>
    </Dialog>
  )
}
