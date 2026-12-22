import { Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { messageFor } from '../lib/messages.ts'
import { audioExt, MAX_AUDIO_BYTES, type SourceStore } from '../lib/sourceStore.ts'
import { Button, Dialog, ErrorText, Switch, TextField, useToast } from '../ui/index.ts'

// Thêm ghi âm: ghi ngay trong app hoặc chọn tệp, xác nhận người kể đồng ý rồi mới tải lên (change ai-audio-proposals, US-4.1).

export function AudioDialog({ store, clanId, treeId, treeName, onClose, onDone }: { store: SourceStore; clanId: string; treeId: string; treeName: string; onClose: () => void; onDone: () => void }) {
  const toast = useToast()
  const [audio, setAudio] = useState<Blob | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [consent, setConsent] = useState(false)
  const [speaker, setSpeaker] = useState('')
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const recorder = useRef<MediaRecorder | null>(null)

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  // Đóng hộp khi đang ghi thì dừng và nhả micro.
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), [])

  const use = (blob: Blob) => {
    setError(null)
    if (!audioExt(blob.type)) return setError('Chỉ nhận tệp âm thanh MP3, M4A, WAV, OGG hoặc WebM.')
    if (blob.size > MAX_AUDIO_BYTES) return setError('Ghi âm lớn hơn 25 MB. Hãy chia thành nhiều đoạn ngắn.')
    setAudio(blob)
    setUrl(URL.createObjectURL(blob))
  }

  const start = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Giọng nói 32 kbps: khoảng 100 phút trong 25 MB.
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 })
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        use(new Blob(chunks, { type: r.mimeType.split(';')[0] }))
      }
      r.start()
      recorder.current = r
      setRecording(true)
    } catch {
      setError('Không dùng được micro. Hãy cấp quyền ghi âm cho trang, hoặc chọn tệp có sẵn.')
    }
  }
  const stop = () => {
    recorder.current?.stop()
    setRecording(false)
  }

  async function submit() {
    if (!audio || !consent) return
    setBusy(true)
    const r = await store.addAudio({ clanId, treeId, title, speaker, audio })
    setBusy(false)
    if (!r.ok) return setError(messageFor(r.error))
    toast('Đã đưa ghi âm vào, AI đang nghe')
    onDone()
    onClose()
  }

  return (
    <Dialog
      title="Thêm ghi âm"
      subtitle={treeName}
      onClose={onClose}
      dirty={audio !== null || recording}
      footer={
        <>
          <Button onClick={onClose}>Huỷ</Button>
          <span className="flex-1" />
          <Button variant="primary" disabled={!audio || !consent || busy} onClick={() => void submit()}>
            {busy ? 'Đang tải lên…' : 'Đưa vào và nghe'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="space-y-3 rounded-2xl bg-surface-muted p-4">
          {recording ? (
            <Button variant="primary" icon={Square} full onClick={stop}>
              Dừng ghi
            </Button>
          ) : (
            <Button icon={Mic} full onClick={() => void start()}>
              {audio ? 'Ghi lại' : 'Bắt đầu ghi âm'}
            </Button>
          )}
          <label className="block text-sm font-medium">
            Hoặc chọn tệp ghi âm (tối đa 25 MB)
            <input type="file" accept="audio/*" className="mt-2 block min-h-11 w-full text-sm" onChange={(e) => e.target.files?.[0] && use(e.target.files[0])} />
          </label>
          {url && !recording && <audio controls src={url} className="w-full" />}
        </div>
        {error && <ErrorText>{error}</ErrorText>}
        <TextField label="Người kể (tuỳ chọn)" value={speaker} onChange={(e) => setSpeaker(e.target.value)} autoComplete="off" />
        <TextField label="Tên gọi (tuỳ chọn)" value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        <Switch label="Người được ghi âm đã đồng ý" description="Bắt buộc: chỉ lưu ghi âm khi người kể đồng ý lưu và cho AI đọc." checked={consent} onChange={setConsent} />
      </div>
    </Dialog>
  )
}
