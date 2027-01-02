-- C713: an absence message is read against the mark again at the moment it
-- would go. When the mark was put right first, the message never leaves and
-- its row ends in a state of its own, 'withdrawn': not needed any more.
-- Not 'failed' and not one of the blocked_ states: those are counted as
-- messages a parent missed, and somebody is asked to look into them. Here
-- there is nothing to mend.

alter type comm_status add value if not exists 'withdrawn';

-- As C224's, and a waiting message may be withdrawn. Nothing follows that.
create or replace function public.communication_log_forward_only() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  was text := old.status::text;
  now_is text := new.status::text;
  rank constant jsonb := '{"queued": 0, "uncertain": 1, "sent": 2, "delivered": 3, "read": 4}';
begin
  if (new.school_id, new.channel, new.created_at) is distinct from (old.school_id, old.channel, old.created_at)
     or new.to_phone is distinct from old.to_phone or new.template_name is distinct from old.template_name or new.dedupe_key is distinct from old.dedupe_key
     or new.body is distinct from old.body or new.thread_id is distinct from old.thread_id or new.sent_by is distinct from old.sent_by
     or (old.provider_message_id is not null and new.provider_message_id is distinct from old.provider_message_id) then
    raise exception 'what a message was never changes' using errcode = 'check_violation';
  end if;
  if was <> 'queued' and (new.template_version is distinct from old.template_version or new.language is distinct from old.language
     or (new.template_params is distinct from old.template_params and not (new.template_params is null and current_user not in ('app_user', 'nca_super')))) then
    raise exception 'what a message was never changes' using errcode = 'check_violation';
  end if;
  if now_is = was then
    return new;
  end if;
  if was = 'queued' and (now_is in ('failed', 'withdrawn') or now_is like 'blocked_%') then
    return new;
  end if;
  if now_is = 'failed' and was in ('sent', 'uncertain') then
    return new;
  end if;
  if rank ? was and rank ? now_is and (rank ->> now_is)::int > (rank ->> was)::int then
    return new;
  end if;
  raise exception 'a message''s state only moves forward (% to % is refused)', was, now_is using errcode = 'check_violation';
end $$;
revoke all on function public.communication_log_forward_only() from public, anon, authenticated, service_role;
