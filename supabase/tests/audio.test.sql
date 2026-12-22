-- Tư liệu ghi âm (change ai-audio-proposals). Chạy: pnpm db:test. Mọi thay đổi bị rollback cuối file.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into public.clans (id, name, slug) values ('00000000-0000-0000-0000-0000000000c1', 'Họ C', 'ho-c-audio');
insert into public.trees (id, clan_id, name) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', 'T1');

select is(public.source_path_tree('00000000-0000-0000-0000-0000000000c1/00000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0000-0000000000d1.webm')::text, '00000000-0000-0000-0000-0000000000b1', 'đường dẫn ghi âm chỉ ra đúng cuốn');
select is(public.source_path_tree('a/b/c.exe'), null, 'đuôi lạ bị từ chối');
select throws_ok($$ insert into public.sources (clan_id, tree_id, kind) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', 'audio') $$, '23514', null, 'ghi âm thiếu đồng ý bị từ chối');
select lives_ok($$ insert into public.sources (clan_id, tree_id, kind, consent_at, storage_path) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', 'audio', now(), '00000000-0000-0000-0000-0000000000c1/00000000-0000-0000-0000-0000000000b1/00000000-0000-0000-0000-0000000000d2.mp3') $$, 'ghi âm có đồng ý');
select throws_ok($$ insert into public.sources (clan_id, tree_id, kind, consent_at, storage_path) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', 'audio', now(), '00000000-0000-0000-0000-0000000000c1/00000000-0000-0000-0000-0000000000b9/00000000-0000-0000-0000-0000000000d3.mp3') $$, '23514', null, 'đường dẫn của cuốn khác bị từ chối');

select * from finish();
rollback;
