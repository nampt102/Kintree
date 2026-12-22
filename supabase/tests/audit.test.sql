-- Lịch sử thay đổi của một cuốn (change audit-log). Chạy: pnpm db:test. Mọi thay đổi bị rollback cuối file.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

create function pg_temp.act(u uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

-- ad: quản trị dòng họ C; v: người xem; st: người lạ.
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'audit-ad@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a2', 'audit-v@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a3', 'audit-st@example.com', 'authenticated', 'authenticated');
insert into public.clans (id, name, slug) values ('00000000-0000-0000-0000-0000000000c1', 'Họ C', 'ho-c-audit');
insert into public.trees (id, clan_id, name) values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', 'T1');
insert into public.memberships (user_id, clan_id, role) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'admin'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000c1', 'viewer');

select pg_temp.act('00000000-0000-0000-0000-0000000000a1');
insert into public.persons (id, tree_id, full_name, gender) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000b1', 'Cha', 'male'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000b1', 'Con', 'male');
insert into public.parent_child (parent_id, child_id, role, kind) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d2', 'father', 'biological');
update public.persons set full_name = 'Con Đổi Tên' where id = '00000000-0000-0000-0000-0000000000d2';
update public.persons set full_name = 'Con Đổi Tên' where id = '00000000-0000-0000-0000-0000000000d2';
update public.persons set removed_at = now(), removal_id = gen_random_uuid() where id = '00000000-0000-0000-0000-0000000000d2';

select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1')), 5, 'thêm 2 người, 1 quan hệ, 1 sửa, 1 gỡ; ghi lại không đổi thì không tính');
select is((select actor_email from public.tree_history('00000000-0000-0000-0000-0000000000b1') limit 1), 'audit-ad@example.com', 'ghi người sửa');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1', p_kind => 'add')), 3, 'lọc: thêm');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1', p_kind => 'edit')), 1, 'lọc: sửa');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1', p_kind => 'remove')), 1, 'lọc: gỡ');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1', p_person => '00000000-0000-0000-0000-0000000000d1')), 2, 'lọc theo người: chính người ấy và quan hệ của họ');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1', p_to => current_date - 2)), 0, 'lọc theo ngày');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1', p_limit => 2)), 2, 'giới hạn số dòng');
select throws_ok($$ select * from public.audit_log $$, '42501', null, 'không đọc thẳng bảng nhật ký');
reset role;

select pg_temp.act('00000000-0000-0000-0000-0000000000a2');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1')), 0, 'người xem không đọc được lịch sử');
reset role;
select pg_temp.act('00000000-0000-0000-0000-0000000000a3');
select is((select count(*)::int from public.tree_history('00000000-0000-0000-0000-0000000000b1')), 0, 'người lạ không đọc được lịch sử');
reset role;
set local role anon;
select throws_ok($$ select * from public.tree_history('00000000-0000-0000-0000-0000000000b1') $$, '42501', null, 'chưa đăng nhập không gọi được');
reset role;

select * from finish();
rollback;
