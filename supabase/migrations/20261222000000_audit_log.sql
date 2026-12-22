-- Kintree: xem lịch sử thay đổi của một cuốn (change audit-log, F12). Bảng audit_log và trigger đã có từ bootstrap-core;
-- thêm cuốn (tree_id), mã giao dịch (tx: gom các dòng của một thao tác), và hàm đọc chỉ dành cho quản trị cuốn.

alter table public.audit_log add column tree_id uuid, add column tx bigint not null default txid_current();
create index on public.audit_log (tree_id, id desc);

create or replace function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  o jsonb;
  n jsonb;
  r jsonb;
  t uuid;
begin
  if tg_op <> 'INSERT' then
    o := to_jsonb(old);
  end if;
  if tg_op <> 'DELETE' then
    n := to_jsonb(new);
  end if;
  -- Ghi lại mà không đổi gì (ngoài dấu giờ) thì không phải một thay đổi.
  if tg_op = 'UPDATE' and (o - 'updated_at') = (n - 'updated_at') then
    return null;
  end if;
  r := coalesce(n, o);
  if tg_table_name = 'trees' then
    t := (r ->> 'id')::uuid;
  elsif tg_table_name = 'persons' then
    t := (r ->> 'tree_id')::uuid;
  else
    select p.tree_id into t from public.persons p where p.id = coalesce(r ->> 'child_id', r ->> 'husband_id')::uuid;
  end if;
  insert into public.audit_log (table_name, row_id, action, old, new, tree_id)
  values (tg_table_name, coalesce(r ->> 'id', (r ->> 'parent_id') || ':' || (r ->> 'child_id')), tg_op, o, n, t);
  return null;
end
$$;

create trigger trees_audit after update on public.trees
for each row execute function public.audit_row();

-- Dòng cũ: điền cuốn từ dữ liệu đã lưu trong dòng.
update public.audit_log a set tree_id = coalesce(
  (coalesce(a.new, a.old) ->> 'tree_id')::uuid,
  (select p.tree_id from public.persons p where p.id = coalesce(coalesce(a.new, a.old) ->> 'child_id', coalesce(a.new, a.old) ->> 'husband_id')::uuid)
) where a.tree_id is null;

-- Đọc lịch sử: chỉ quản trị cuốn; lọc theo người, loại việc, người sửa, khoảng ngày (giờ Việt Nam); phân trang lùi theo id.
create function public.tree_history(
  p_tree uuid,
  p_person uuid default null,
  p_kind text default null,
  p_actor uuid default null,
  p_from date default null,
  p_to date default null,
  p_before bigint default null,
  p_limit int default 50
)
returns table (id bigint, tx bigint, table_name text, action text, old jsonb, new jsonb, actor uuid, actor_email text, at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.tx, a.table_name, a.action, a.old, a.new, a.actor, u.email::text, a.at
  from public.audit_log a
  left join auth.users u on u.id = a.actor
  where a.tree_id = p_tree
    and public.tree_role(p_tree) = 'admin'
    and (p_before is null or a.id < p_before)
    and (p_actor is null or a.actor = p_actor)
    and (p_from is null or a.at >= (p_from::timestamp at time zone 'Asia/Ho_Chi_Minh'))
    and (p_to is null or a.at < ((p_to + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'))
    and (p_person is null or p_person::text in (
      coalesce(a.new, a.old) ->> 'id', coalesce(a.new, a.old) ->> 'parent_id', coalesce(a.new, a.old) ->> 'child_id',
      coalesce(a.new, a.old) ->> 'husband_id', coalesce(a.new, a.old) ->> 'wife_id'))
    and (p_kind is null
      or (p_kind = 'add' and a.action = 'INSERT')
      or (p_kind = 'remove' and a.action = 'UPDATE' and a.old ->> 'removed_at' is null and a.new ->> 'removed_at' is not null)
      or (p_kind = 'restore' and a.action = 'UPDATE' and a.old ->> 'removed_at' is not null and a.new ->> 'removed_at' is null)
      or (p_kind = 'edit' and a.action = 'UPDATE' and (a.old ->> 'removed_at') is not distinct from (a.new ->> 'removed_at')))
  order by a.id desc
  limit least(greatest(p_limit, 1), 200)
$$;
revoke all on function public.tree_history(uuid, uuid, text, uuid, date, date, bigint, int) from public, anon;
grant execute on function public.tree_history(uuid, uuid, text, uuid, date, date, bigint, int) to authenticated;
revoke all on public.audit_log from anon, authenticated;
