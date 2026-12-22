# Trạng thái dự án

> Đọc file này đầu tiên mỗi phiên. Cập nhật cuối mỗi bước/phiên. Giữ dưới ~150 dòng; lịch sử chi tiết nằm ở `changes/archive/` và git log.

**Cập nhật lần cuối:** 2026-12-22

## Phase hiện tại
Phase 1 — MVP: dựng được khung gia phả từ ghi âm/ảnh qua AI đề xuất + hàng chờ duyệt (xem `docs/PRD.md`). Phase 0 (kiểm chứng AI bằng tư liệu thật) tạm bỏ qua theo quyết định của chủ dự án.

## Bước đang làm
Không có change đang mở. Các bước 1–8 đã xong (2026-12-22); đang chờ chủ dự án deploy theo `docs/deploy.md`.

## Bước tiếp theo
1. Deploy lên Supabase Free + Cloudflare Pages (`docs/deploy.md`, chưa chạy thử trên máy chủ thật).
2. Thử AI thật: ảnh và ghi âm (`AI_IMAGE_MODEL`, `AI_AUDIO_MODEL`).
3. Kiểm tay trên iPhone / Android / máy gập; thử in poster và tệp GEDCOM của phần mềm khác.
4. Bước 9 (Capacitor, lên store) khi web đã chạy thật.

## Việc bị chặn / chờ quyết định
- `ui-design-system` — chờ kiểm tay trên máy thật; "iPhone Duo" = iPhone gập của Apple; thông số và việc Safari báo nếp gập chưa xác nhận, kiểm trên máy thật/giả lập khi có (design R3).

## Bảng tiến độ

| # | Bước | Trạng thái | Change / PR | Ghi chú |
|---|---|---|---|---|
| 1 | Nền tảng: monorepo, lịch âm, ngày giỗ, schema (E1) | done | `bootstrap-core` | archive 2026-10-26 |
| 2 | Dựng cây (E2, F1–F4), dữ liệu cục bộ trước | done | `tree-editing` | archive 2026-10-26 |
| 2b | Thiết kế UI/UX: hệ thống thiết kế, làm lại màn hiện có | done | `ui-design-system` | archive 2026-10-26; còn kiểm tay máy thật |
| 3a | Đăng nhập, dòng họ, RLS, lưu trên máy chủ (E3, F10) | done | `cloud-auth-storage` | 25/25 task; ADR 0007, 0008; Google + Gmail SMTP đã thử |
| 3b | Lời mời (email + link xem), quản lý thành viên (E3) | done | `clan-invites` | "Tôi là ai" dời sang `kinship-terms` |
| 3c | Bộ component shadcn/ui, làm lại form | done | `ui-components` | archive 2026-10-28; 15/15 task; ADR 0010; bản mẫu đã duyệt (D1 toàn màn) |
| 4 | AI chép phả: nguồn, đề xuất, duyệt (E4, F5–F7) | done | `ai-image-proposals`, `ai-audio-proposals` | ghi âm xong 2026-12-22 (giả lập; chưa thử AI thật) |
| 5a | Lịch tháng âm–dương, giỗ, sinh nhật, sắp tới (E5, F8) | done | `lunar-calendar-view` | archive 2026-11-02; 8/8 task; spec `family-calendar` |
| 5b | Push nhắc giỗ 7 ngày, 1 ngày, đúng ngày (F11) | done | `anniversary-push` | archive 2026-11-03; 10/10 task; ADR 0013; Web Push đã thử thật trên Chrome máy tính; FCM chờ Capacitor; chưa thử iPhone/Android và lịch trên Supabase thật |
| 6 | Xưng hô ba miền (E6, F9) | done | `kinship-terms` | archive 2026-12-22; spec `kinship-terms`; một phần từ gọi thông gia chưa có nguồn xác nhận (design D2) |
| 7 | Nhật ký thay đổi (E7, F12) | done | `audit-log` | archive 2026-12-22; spec `change-history` |
| 8 | Poster PDF, GEDCOM (E8, F13) | done | `export-poster-gedcom` | archive 2026-12-22; spec `data-export`; chưa thử in thật và tệp GEDCOM của phần mềm khác |
| 9 | Bọc Capacitor, lên store | todo | | sau khi 1–8 chạy trên web |

User stories chi tiết: `docs/user-stories.md`.

## Quyết định chính (link tới `decisions/`)
- `0001-stack-web-mobile` — Vite + React + TS, bọc Capacitor; landing bằng Astro.
- `0002-postgres-khong-graph-db` — Postgres (Supabase), không dùng FalkorDB.
- `0003-ai-chi-de-xuat-co-nguon` — AI chỉ tạo đề xuất; mỗi trường gắn nguồn.
- `0004-skills-cho-ai-agent` — skill chính cho từng loại việc; hallmark cho landing/audit, ui-ux-pro-max cho app.
- `0005-ai-nhieu-nha-cung-cap` — gọi được OpenAI, Claude, Gemini qua Vercel AI SDK; chọn model bằng cấu hình.
- `0006-gia-nguoi-danh-dau-va-du-lieu-cuc-bo-truoc` — gỡ người = đánh dấu đã gỡ (giữ dữ liệu); cây lưu `localStorage` trước, Supabase sau.
- `0007-dang-nhap-va-luu-tru-tren-may-chu` — Google + email OTP, Supabase local trước, dữ liệu chỉ trên máy chủ (thay phần lưu cục bộ của 0006).
- `0011-ai-doc-anh-de-xuat-va-ai-gia-lap` — AI đọc ảnh chỉ tạo đề xuất; chạy bằng bộ giả lập, nhà cung cấp thật chọn bằng `AI_IMAGE_MODEL`; nhận người kèm quan hệ; gộp không ghi đè.
- `0008-saas-chi-quan-tri-sua-quan-tri-nen-tang-cap-dong-ho` — chỉ quản trị thêm/sửa/xoá; quản trị nền tảng cấp dòng họ; hai vai trò admin/viewer; xoá cuốn = đánh dấu.
- `0009-moi-thanh-vien-email-va-link-xem` — mời bằng email (mọi vai trò) và link (chỉ xem, hạn, mã mời, khoá khi sai); chỉ quản trị dòng họ quản lý thành viên; luôn còn quản trị; không gửi thư.

## Rủi ro mở
- `ui-design-system` chưa kiểm trên thiết bị thật: vùng an toàn và bàn phím ảo của iPhone, kéo tấm trượt bằng ngón tay, chụm hai ngón; bố cục theo nếp gập (test máy gập bị bỏ qua vì Chrome không báo hai đoạn vùng nhìn khi giả lập; iPhone gập của Apple chưa rõ Safari có báo không).
- Playwright dùng Google Chrome cài trên máy (`channel: 'chrome'`) vì mạng chặn tải Chromium (lỗi chứng chỉ TLS); máy khác không có Chrome thì đặt `PW_CHANNEL=msedge` hoặc chạy `npx playwright install chromium`.
- Bỏ lưu cục bộ (ADR 0007) mâu thuẫn với "xem offline" trong PRD/ADR 0001 (giảm rủi ro Apple 4.2) — quyết định lại khi làm bản iOS.
- Đăng nhập Google và email OTP qua Gmail SMTP đã thử thật ở máy local (2026-10-27, chủ dự án đăng nhập được). Máy này sau tường lửa Sophos: sau mỗi `db:start` phải chạy `pnpm db:trust-ca`. SMTP thật bật thì e2e đọc OTP hỏng (xem `kb/tech-stack.md`).
- `supabase/config.toml` đang nới giới hạn cho máy phát triển (`email_sent = 100`, giới hạn đăng nhập 1.000) và site_url `localhost:5173`: phải đặt lại khi dựng môi trường hosted (kèm SMTP thật).
- Mở cuốn cần mạng và đăng nhập (ADR 0007); không có xem offline. Hai người cùng sửa **một** người: lần ghi sau thắng, không báo (design R2).
- Thông tin cá nhân người sống lưu trên máy chủ nhưng chưa có chính sách/đồng ý (Nghị định 13/2023): xử lý trước khi ra mắt công khai.
- Giao diện chưa có test tự động (R3 trong design): kiểm tay 2026-10-26 trong Browser pane. Đã kiểm ở 375 px (mô phỏng): không cuộn ngang, mọi nút ≥ 44 px, chạm khung mở bảng thông tin dạng tấm trượt dưới; ở desktop: trỏ chuột hiện nút, bấm đúp mở hồ sơ. **Chưa kiểm cảm ứng thật** (kéo một ngón, chụm hai ngón) và chỉ kiểm cuốn 1.000 người ở mức đo: bố cục ~3 ms; kéo/phóng to không sinh tác vụ dài; bấm chọn một khung sinh tác vụ dài ~50–175 ms (đã dựng chỉ mục nút một lần và giữ nguyên đối tượng khung không đổi; phần còn lại có thể do MiniMap vẽ cả nghìn khung). Cây thử ngẫu nhiên rộng ~99.000 px nên zoom vừa khung chạm mức tối thiểu 0,05.
- AI đọc sai phả Hán Nôm / giọng các cụ (Phase 0 bị bỏ qua) — đo độ chính xác ngay khi làm change `ai-sources-proposals`.
- Lịch âm trước 1968 (ít nhất miền Nam) theo UTC+8, code dùng UTC+7 — ngày giỗ người mất trước 1968 có thể lệch 1 ngày; xem `kb/tech-stack.md`.
- Lịch âm sai tháng 7/1967 (điểm sóc 00:00:03, sát nửa đêm) theo PyEphem; ca biên vài giây cần lịch chính thức — xem `kb/tech-stack.md`.
- Bảng Tết test lấy từ 2 gói phần mềm có thể cùng gốc Hồ Ngọc Đức, chưa đối chiếu lịch giấy — xem `packages/core/test/fixtures/tet.json`.
- Apple Guideline 4.2 với app Capacitor — có camera, ghi âm, push, offline.
- Nghị định 13/2023 khi đặt server ở Singapore — cần tư vấn pháp lý trước khi ra mắt.

## Gần đây (tối đa ~10 dòng, mới nhất trên cùng)
- 2026-12-22: Thêm `docs/deploy.md`; kiểm migration dựng được từ CSDL trống (`supabase db diff`, không lệch).
- 2026-12-22: `ai-audio-proposals` xong và archive: ghi âm/tải tệp kèm đồng ý, đề xuất có đoạn nghe lại; **chưa thử với AI thật** (`AI_AUDIO_MODEL`).
- 2026-12-22: `export-poster-gedcom` xong và archive: poster PDF/SVG, xuất và nhập GEDCOM.
- 2026-12-22: `audit-log` xong và archive: xem lịch sử (lọc), khôi phục giá trị cũ và người đã gỡ. Làm liền không chờ duyệt theo chủ dự án.
- 2026-12-22: Archive `kinship-terms` (tạo spec `kinship-terms`).
- 2026-12-22: `kinship-terms` bổ sung cách gọi vợ hai/chồng sau, vợ/chồng của anh chị em họ và anh em ông bà, con dâu/rể gọi theo chồng/vợ (core 395 test); phần lớn chưa có nguồn xác nhận (design D2). Chờ chủ dự án xem rồi commit, archive.
- 2026-11-04: `kinship-terms` xong giao diện (chọn "Tôi là ai", nhãn xưng hô trên cây và danh sách, khối Xưng hô trong bảng người, hộp Tra quan hệ); Vitest 131 + core 391, pgTAP 200, Playwright 135 qua (4 bỏ qua). Lưu ý môi trường: sau khi Docker Desktop khởi động lại, container `supabase_edge_runtime_kintree` có thể không tự chạy (`docker start supabase_edge_runtime_kintree` rồi `pnpm db:trust-ca`), và cổng DB/mail đôi khi cần `docker restart` container tương ứng.
- 2026-11-04: `kinship-terms` duyệt bảng từ gọi; xong lõi `kinship.ts` (core 391 test), bảng `tree_self` + RLS (pgTAP 200 assertion), `selfStore`; bản mẫu giao diện chờ duyệt. Lưu ý: sau khi khởi động lại máy, CLI không nối được DB từ máy chủ (kết nối bị ngắt), nên migration và pgTAP được chạy qua `docker exec`.
- 2026-11-04: Đề xuất `kinship-terms`: "Tôi là ai" theo cuốn, từ gọi ba miền (bảng chờ duyệt), nhãn trên cây, tra quan hệ hai người.
- 2026-11-03: Archive `anniversary-push` (tạo spec `anniversary-reminders`); chủ dự án đã thử gửi Web Push thật trên Chrome (cần CA mạng công ty trong container function, `VAPID_SUBJECT` tự thêm `mailto:`).
- 2026-11-02: `anniversary-push` xong giao diện (thẻ Nhắc ngày giỗ, service worker, manifest, mở từ thông báo `#calendar/<dòng họ>`, `pnpm vapid:gen`); ADR 0013; Vitest 127, pgTAP 189, Playwright 129 qua (4 ca lỗi do tải ở lần chạy đầy đủ, qua khi chạy riêng). Gửi Web Push thật chưa thử.
- 2026-11-02: `anniversary-push` xong DB (migration + pgTAP 189), bộ gửi `send-reminders` (mock, e2e 3 ca; Web Push `web-push` chạy trong Deno, gửi thật chưa thử), lịch pg_cron 7:00 giờ VN (`pnpm reminders:schedule`); bản mẫu giao diện chờ duyệt. Mã lịch sao vào function bằng `pnpm sync:core`.
- 2026-11-02: Archive `lunar-calendar-view` (tạo spec `family-calendar`); mở change `anniversary-push` với `proposal.md` (Web Push trước, FCM sau Capacitor), chờ chốt câu hỏi mở.
- 2026-11-02: `lunar-calendar-view` xong giao diện (màn Ngày giỗ, mục thanh bên, thẻ sắp tới, mở người từ lịch); e2e `calendar.spec.ts`, Playwright 123 qua (2 worker). Windows khoá cổng 54238–54337 nên đổi cổng Supabase local sang 553xx (`config.toml`); nếu dùng Google đăng nhập, đổi Redirect URI sang `http://127.0.0.1:55321/auth/v1/callback`.
- 2026-11-02: Đổi nền app sang trắng tinh (ADR 0012) theo ý chủ dự án; bản mẫu lịch đã duyệt, kế tiếp làm giao diện lịch (nhóm 4).
- 2026-11-02: `lunar-calendar-view` xong lõi lịch (`core/calendar.ts`: lưới tháng, giỗ, sinh nhật, sắp tới; 22 test mới, core 357) và `calendarStore` (6 test); bản mẫu giao diện chờ duyệt.
- 2026-10-28: Đề xuất `lunar-calendar-view` (lịch tháng âm–dương cấp dòng họ, giỗ + sinh nhật mọi cuốn, sắp tới 30 ngày, lọc cuốn; push để `anniversary-push` sau); chủ dự án bỏ qua ghi âm và lọc người còn sống để làm bước kế.
- 2026-10-28: Archive `ai-image-proposals` (tạo `ai-sources`, `proposal-review`); chủ dự án đã thử đọc ảnh bằng Anthropic thật; gom khoá về `supabase/.env`, sửa `db:env`, sửa schema rỗng bị Anthropic từ chối.
- 2026-10-28: `ai-image-proposals` xong giao diện (16/16): đưa ảnh vào, ngăn Tư liệu, hàng chờ duyệt cạnh ảnh (nhận người kèm quan hệ, sửa rồi nhận, gộp người trùng, bỏ kèm lý do), dấu và hộp nguồn; ADR 0011; pgTAP 168, Vitest core 335 + app 101, Playwright 120 qua ×2 (1 bỏ qua). Nhà cung cấp AI thật chưa thử (chưa có khoá).
- 2026-10-28: `ai-image-proposals` xong hạ tầng + DB + Edge Function + lớp dữ liệu (8/16): Storage và edge-runtime bật trong `db:start` (thêm function mới phải `db:stop` rồi `db:start`), migration `ai_image_proposals`, function `extract-image` với AI giả lập, `core` thêm `findSimilarPersons`/`linkParent`, thông dịch đề xuất; pgTAP 168, Vitest core 335 + app 101, e2e function 5; bản mẫu giao diện chờ duyệt.
- 2026-10-28: Đề xuất `ai-image-proposals` (lát đầu AI chép phả: ảnh bia mộ/phả → Edge Function → đề xuất → hàng chờ duyệt, nguồn từng trường; AI giả lập vì chưa có khoá; ghi âm để change sau).
- 2026-10-28: Archive `ui-components` (sync `app-ui-foundation`) và `clan-invites` (tạo `clan-membership`, sync `platform-admin`); chủ dự án đã thử tay luồng Google với link mời: ổn.
- 2026-10-28: Làm xong `ui-components`: shadcn/Radix cho nút, ô nhập, ô chọn (danh sách tự vẽ), nhóm nút chọn một, công tắc, hộp thoại, menu, thông báo (Sonner); form hồ sơ chia 4 nhóm; e2e 105 qua ×3 (1 bỏ qua), Vitest 73, JS gzip 226 → 282 KB; còn chủ dự án duyệt app chạy thật.
- 2026-10-28: Đề xuất `ui-components` (dùng shadcn/ui, làm lại form hồ sơ và ô chọn) + bản mẫu chờ duyệt; sửa ngay: nút quanh khung người bị khung kế bên che, thanh "Đang xem riêng nhánh" dính thanh trên. Thêm `supabase/seed.sql` (4 dòng họ mẫu).
- 2026-10-27: `clan-invites` làm xong giao diện theo bản mẫu đã duyệt: màn Thành viên (mời email, link mời, đổi vai trò, gỡ), màn nhận lời mời (giữ link qua đăng nhập, cả khi dán link vào thẻ đang mở), chi tiết dòng họ cho quản trị nền tảng; ADR 0009; pgTAP 120, Vitest 328 + 73, Playwright 100 qua ×3 (1 bỏ qua), build sạch.
- 2026-10-27: `clan-invites` làm xong DB + lớp dữ liệu (7/15): migration `clan_invites` (bảng `invites` thay `clan_admin_invites`, `invite_links`, trigger giữ quản trị cuối, RPC `member_*`/`link_*`/`platform_*_clan_admin`), pgTAP 120 qua, Vitest app 73; bản mẫu giao diện chờ duyệt.
- 2026-10-27: Đề xuất `clan-invites`: mời bằng email (quản trị/xem, dòng họ/cuốn), link mời chỉ cấp quyền xem (hạn, mã mời, khoá sau 5 lần sai), màn Thành viên, giữ quản trị cuối, quản trị nền tảng xem/thêm/gỡ quản trị; không gửi thư; "Tôi là ai" dời sang `kinship-terms`.
- 2026-10-27: Chủ dự án duyệt, archive `ui-polish` (sync `app-ui-foundation`, `family-tree-viewing`, `responsive-layout`).
- 2026-10-27: Làm xong `ui-polish`: token đỏ trầm, nút viên thuốc, trang nhà dòng họ, không gian làm việc (thanh nổi, thẻ/ngăn thông tin nổi), khung người mới, thanh bên ≥ 1200 px, đếm người/thành viên; Vitest 58, Playwright 79 qua ×3; còn chủ dự án duyệt ảnh.
- 2026-10-27: `ui-polish` qua 3 vòng bản mẫu (`mockup.html`, `buttons.html`, `layout.html`): bỏ vàng đồng, nút viên thuốc, bố cục ghép trang nhà dòng họ + không gian làm việc; sửa thêm spec `responsive-layout`.
- 2026-10-27: Rà giao diện bằng `ui-ux-pro-max`, đề xuất change `ui-polish` (tông đỏ trầm di sản, toàn bộ màn, chưa làm chế độ tối).
- 2026-10-27: Làm xong `cloud-auth-storage` 25/25: migration `auth_access` (RLS, `create_tree`, `platform_*`, `apply_tree_changes`), `cloudStore` + hàng đợi ghi, đăng nhập OTP, màn dòng họ/cuốn/quản trị nền tảng; 41 test e2e mới (67 qua); ADR 0008.
- 2026-10-26: Đổi `cloud-auth-storage` sang mô hình SaaS theo chủ dự án: chỉ quản trị nền tảng tạo dòng họ và chỉ định quản trị, bỏ vai trò biên tập (chỉ admin/viewer), xoá cuốn = đánh dấu + gõ tên xác nhận; thêm spec `platform-admin`.
- 2026-10-26: Đề xuất `cloud-auth-storage` (tách `auth-invite-roles` làm hai: phần này và `clan-invites`).
- 2026-10-26: Archive `ui-design-system`, sync 2 spec (`app-ui-foundation`, `responsive-layout`) vào `openspec/specs/`.
- 2026-10-26: Làm xong `ui-design-system` 22/22: token, `src/ui/`, làm lại 7 màn hình, 27 test Playwright (26 qua, 1 bỏ qua) ổn định qua 5 lần chạy; sửa lỗi nút thu gọn đè giữa khung ở mức phóng nhỏ.
- 2026-10-26: Chạy `ui-ux-pro-max` để rà `ui-design-system`: thêm `line-strong` (viền ô nhập ≥ 3:1), thang z-index, chuyển động vào/ra, tên khung 2 dòng, xác nhận khi đóng có dữ liệu, điều hướng Back; không dùng Atkinson Hyperlegible (thiếu bộ chữ Việt).
- 2026-10-26: Đề xuất change `ui-design-system` (ưu tiên trước đăng nhập); ghi ADR 0007 cho change đăng nhập.
- 2026-10-26: Archive `tree-editing`, sync 2 spec (`family-tree-editing`, `family-tree-viewing`) vào `openspec/specs/`.
- 2026-10-26: Làm xong `tree-editing`: thao tác sửa cây, bố cục, tìm kiếm ở `core` (327 test); giao diện cây, hồ sơ, danh sách ở `apps/app`.
- 2026-10-26: Đề xuất change `tree-editing`; chốt dữ liệu cục bộ trước và gỡ người = đánh dấu đã gỡ.
