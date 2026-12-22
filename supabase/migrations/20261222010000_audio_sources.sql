-- Kintree: tư liệu ghi âm (change ai-audio-proposals, F5). Dùng chung kho `sources`, bảng tư liệu và hàng chờ đề xuất của ảnh.

-- Kho: thêm định dạng âm thanh và nâng giới hạn 25 MB (ảnh vẫn được thu nhỏ còn ≤ 2048 px trước khi tải).
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array['image/jpeg', 'audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg']
where id = 'sources';

create or replace function public.source_path_tree(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select ((regexp_match(p_name, '^[0-9a-f-]{36}/([0-9a-f-]{36})/[0-9a-f-]{36}\.(jpg|webm|m4a|mp3|wav|ogg)$'))[1])::uuid
$$;

-- Ghi âm chỉ được lưu khi người được ghi đã đồng ý (US-4.1). Đường dẫn tệp phải nằm trong đúng cuốn của tư liệu.
alter table public.sources
  add constraint sources_audio_consent check (kind <> 'audio' or consent_at is not null),
  add constraint sources_path_in_tree check (storage_path is null or public.source_path_tree(storage_path) = tree_id);
