# Deploy Kintree lên host miễn phí

Hai phần: **web tĩnh** (Cloudflare Pages; Netlify, Vercel làm tương tự) và **máy chủ** (Supabase gói Free).
Chưa ai chạy thử trọn quy trình này trên máy chủ thật; chỗ nào lỗi thì ghi lại vào `openspec/status.md`.

Gói miễn phí có giới hạn (dung lượng, số lần gọi, có thể tạm ngưng dự án khi lâu không dùng): xem trang giá hiện tại trước khi mời cả họ vào dùng.

## 1. Supabase

1. Tạo project tại supabase.com (chọn vùng Singapore). Ghi lại **Project ref**, **Project URL**, **anon key**, **service_role key**.
2. Ở thư mục gốc repo:

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref <ref>
pnpm exec supabase db push
pnpm sync:core
pnpm exec supabase functions deploy extract-image
pnpm exec supabase functions deploy send-reminders
```

Chỉ `db push` (đẩy migration). **Không** chạy `db push --include-seed` (dữ liệu mẫu hư cấu) và **không** chạy `config push` (sẽ đẩy cấu hình máy phát triển: `localhost`, giới hạn nới lỏng).

### Đăng nhập (làm trong Dashboard → Authentication)

- **URL Configuration:** Site URL = địa chỉ web thật; thêm cùng địa chỉ ấy vào Redirect URLs.
- **SMTP:** bật Custom SMTP (ví dụ Gmail với App Password). Thư mặc định của Supabase chỉ đủ để thử.
- **Email Templates:** dán nội dung `supabase/templates/magic_link.html` vào "Magic Link" và `confirmation.html` vào "Confirm signup" (thư phải có mã `{{ .Token }}`), tiêu đề "Mã đăng nhập Kintree".
- **Email OTP length:** 6.
- **Google (tuỳ chọn):** bật provider Google, điền Client ID/Secret; trong Google Cloud thêm Redirect URI `https://<ref>.supabase.co/auth/v1/callback`.

### Khoá cho function

Chỉ đặt những gì dùng tới; bỏ trống AI thì chạy **giả lập** (đề xuất mẫu, không đọc thật).

```bash
pnpm vapid:gen
```

```bash
pnpm exec supabase secrets set PUSH_PROVIDER=webpush VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:ban@example.com REMINDER_CRON_KEY=...
```

```bash
pnpm exec supabase secrets set AI_IMAGE_MODEL=anthropic:<model> ANTHROPIC_API_KEY=... AI_AUDIO_MODEL=google:<model> GOOGLE_GENERATIVE_AI_API_KEY=...
```

(Giá trị VAPID lấy trong `supabase/.env` sau khi chạy `vapid:gen`. Đừng đặt `DENO_TLS_CA_STORE`: chỉ dùng cho mạng có tường lửa giải mã SSL ở máy bạn.)

### Lịch nhắc giỗ

Dashboard → SQL Editor: dán `supabase/schedule-reminders.sql`, thay `:'url'` bằng `'https://<ref>.supabase.co/functions/v1/send-reminders'` và `:'key'` bằng `'<REMINDER_CRON_KEY>'`, rồi chạy.

### Quản trị nền tảng đầu tiên

PowerShell:

```powershell
$env:SUPABASE_URL="https://<ref>.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="<service_role>"; pnpm admin:promote ban@example.com
```

`service_role` bỏ qua mọi quyền: không đưa vào web, không commit, xoá biến sau khi dùng.

## 2. Web (Cloudflare Pages)

Workers & Pages → Create → Pages → nối repo GitHub.

| Mục | Giá trị |
|---|---|
| Build command | `pnpm --filter app build` |
| Output directory | `apps/app/dist` |
| Root directory | (để trống) |

Biến môi trường (đặt trước lần build đầu; đổi biến phải build lại):

| Biến | Giá trị |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon key (công khai được) |
| `VITE_AUTH_GOOGLE` | `1` nếu bật Google, không thì bỏ |
| `VITE_VAPID_PUBLIC_KEY` | khoá công khai VAPID (nếu bật nhắc giỗ) |

App không cần cấu hình chuyển hướng (không dùng đường dẫn con).

## 3. Kiểm sau khi deploy

1. Đăng nhập bằng email, nhận mã.
2. Quản trị nền tảng tạo dòng họ, chỉ định quản trị; tạo cuốn, thêm vài người.
3. Mời một người xem bằng link; kiểm họ không sửa được.
4. Đưa một ảnh bia mộ và một đoạn ghi âm vào, duyệt đề xuất.
5. Bật nhắc giỗ trên điện thoại (iPhone phải "Thêm vào Màn hình chính" trước).
6. Xuất GEDCOM và giữ làm bản sao lưu; gói miễn phí không nên coi là nơi giữ duy nhất.

## Trước khi mời người ngoài gia đình

- Công bố chính sách dữ liệu cá nhân và xin đồng ý (Nghị định 13/2023): app đang lưu thông tin người còn sống và ghi âm.
- Đặt `VAPID_SUBJECT` là email thật.
