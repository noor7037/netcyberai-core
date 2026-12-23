-- C569: one school, one link. A family that redeems a new code for a school it is already linked to (usually a second
-- guardian record for the same parent, made by "Add guardian") no longer ends up with the school twice.
--   * An older open link of the same account and school is closed (revoked_by 'family', the value the check allows)
--     when its guardian has no child at the school (orphan), or every child of that guardian is also a child of the
--     new guardian. Its child links move to the new link where the student fits and are dropped otherwise.
--   * Any other same-school link stays: two guardians can have different children. No unique index on
--     (account_id, school_id) is added.
--   * The same rules run once over the existing rows, idempotent.

-- 1. One internal helper, used by the redeem function and the cleanup. Not granted to any role.
create function family.supersede_same_school_links(p_account uuid, p_school uuid, p_keep uuid)
returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_keep_parent uuid;
  v_old record;
  v_closed integer := 0;
begin
  select l.parent_id into v_keep_parent from family.school_links l
   where l.link_id = p_keep and l.account_id = p_account and l.school_id = p_school and l.revoked_at is null;
  if v_keep_parent is null then
    return 0;
  end if;
  for v_old in
    select l.link_id, l.parent_id from family.school_links l
     where l.account_id = p_account and l.school_id = p_school and l.revoked_at is null and l.link_id <> p_keep
       and ( not exists (select 1 from public.parent_student_map m where m.parent_id = l.parent_id)
          or not exists (select 1 from public.parent_student_map m
                          where m.parent_id = l.parent_id
                            and m.student_id not in (select n.student_id from public.parent_student_map n where n.parent_id = v_keep_parent)) )
  loop
    update family.child_links c set link_id = p_keep
     where c.link_id = v_old.link_id and c.account_id = p_account
       and c.student_id in (select n.student_id from public.parent_student_map n where n.parent_id = v_keep_parent)
       and not exists (select 1 from family.child_links k where k.link_id = p_keep and k.student_id = c.student_id);
    delete from family.child_links c where c.link_id = v_old.link_id and c.account_id = p_account;
    update family.school_links l set revoked_at = now(), revoked_by = 'family' where l.link_id = v_old.link_id and l.revoked_at is null;
    v_closed := v_closed + 1;
  end loop;
  return v_closed;
end
$$;
revoke all on function family.supersede_same_school_links(uuid, uuid, uuid) from public;

-- 2. The redeem function gains an output column (so it is dropped and made again; same signature, security, grants).
drop function public.family_redeem_connect_code(text, uuid);
create function public.family_redeem_connect_code(p_code_hash text, p_account uuid)
returns table (link_id uuid, school_name text, replaced integer)
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_school uuid;
  v_parent uuid;
  v_link uuid;
  v_replaced integer;
begin
  if p_account is null or p_account is distinct from family.current_account() then
    return;
  end if;
  update public.family_connect_codes c
     set used_at = now()
   where c.code_hash = p_code_hash and c.used_at is null and c.expires_at > now()
  returning c.school_id, c.parent_id into v_school, v_parent;
  if v_school is null then
    return;
  end if;
  select l.link_id into v_link from family.school_links l
   where l.account_id = p_account and l.school_id = v_school and l.parent_id = v_parent and l.revoked_at is null;
  if v_link is null then
    insert into family.school_links as l (account_id, school_id, parent_id) values (p_account, v_school, v_parent)
    returning l.link_id into v_link;
  end if;
  v_replaced := family.supersede_same_school_links(p_account, v_school, v_link);
  return query select v_link, sc.name, v_replaced from public.schools sc where sc.school_id = v_school;
end
$$;
revoke all on function public.family_redeem_connect_code(text, uuid) from public;
grant execute on function public.family_redeem_connect_code(text, uuid) to family_app;

-- 3. One-off cleanup of existing rows: for each account and school with more than one open link, keep the newest and
--    apply the same two rules. A second run finds nothing to close.
do $$
declare
  r record;
  v_keep uuid;
  v_total integer := 0;
begin
  for r in
    select l.account_id, l.school_id from family.school_links l where l.revoked_at is null
     group by l.account_id, l.school_id having count(*) > 1
  loop
    select l.link_id into v_keep from family.school_links l
     where l.account_id = r.account_id and l.school_id = r.school_id and l.revoked_at is null
     order by l.linked_at desc, l.link_id desc limit 1;
    v_total := v_total + family.supersede_same_school_links(r.account_id, r.school_id, v_keep);
  end loop;
  raise notice 'c569: % duplicate school links closed', v_total;
end
$$;
