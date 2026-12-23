-- Slice 0 (draft for review). 1: testing mode off. The platform already reads anything but 'on' as off.
update control.settings set value = '"off"'::jsonb where key = 'ai.testing_mode';

-- 2: a family sees a stored response only once a person has checked it. This one policy covers every reader that runs
-- as family_app (Understand, worksheets, offline packs, and any added later). Staff tools use nca_super.
drop policy responses_family_read on content.responses;
create policy responses_family_read on content.responses as permissive for select to family_app
  using (status = 'checked');

-- 3: the database's own check also stops reading testing mode. A children's route can be saved only on a provider
-- Control has cleared; the rest of the function is the one from 20261030071830, unchanged.
create or replace function control.ai_profile_minors_check() returns trigger
language plpgsql set search_path = '' as $$
declare
  p text;
begin
  if not new.carries_child_words then return new; end if;
  if tg_op = 'UPDATE' and new.provider_id is not distinct from old.provider_id and new.fallback = old.fallback and old.carries_child_words then
    return new;
  end if;
  for p in select new.provider_id union select f ->> 'provider' from jsonb_array_elements(new.fallback) f loop
    if p is not null and not exists (select 1 from control.ai_providers where provider_id = p and cleared_for_minors) then
      raise exception 'provider % is not cleared for minors', p using errcode = 'check_violation';
    end if;
  end loop;
  return new;
end $$;
revoke all on function control.ai_profile_minors_check() from public, anon, authenticated, service_role;

-- 4: the same for a children's profile's paid route (control.ai_paid_routes, 20261112120000): its own check read
-- testing mode too. The rest of the function is unchanged.
create or replace function control.ai_paid_route_minors_check() returns trigger
language plpgsql set search_path = '' as $$
declare
  p text;
begin
  if not exists (select 1 from control.ai_profiles a where a.profile_id = new.profile_id and a.carries_child_words) then return new; end if;
  if tg_op = 'UPDATE' and new.provider_id is not distinct from old.provider_id and new.fallback = old.fallback then return new; end if;
  for p in select new.provider_id union select f ->> 'provider' from jsonb_array_elements(new.fallback) f loop
    if p is not null and not exists (select 1 from control.ai_providers where provider_id = p and cleared_for_minors) then
      raise exception 'provider % is not cleared for minors', p using errcode = 'check_violation';
    end if;
  end loop;
  return new;
end $$;
revoke all on function control.ai_paid_route_minors_check() from public, anon, authenticated, service_role;

-- 5: with 2, a family no longer reads an AI-made response, so Control's review queue (most asked first) is counted
-- here instead: each live answer to a topic that already has a waiting AI-made response adds one ask to it. A response
-- made in this same transaction (the first answer) is not counted, as before. Only the count changes.
create function content.count_waiting_ask(p_board text, p_class integer, p_subject text, p_topic text, p_language text, p_style text, p_prompt_version text)
returns void
language sql security definer set search_path = '' as $$
  update content.responses set asks = asks + 1
   where board_id = p_board and class_level = p_class and subject = p_subject and topic_key = p_topic and language = p_language
     and style = p_style and prompt_version = p_prompt_version and status = 'ai_made' and created_at < now()
     -- Only for a class the calling family has a child in, so no family can raise another class's queue.
     and exists (select 1 from family.children c where c.account_id = family.current_account() and c.class_level = p_class)
$$;
revoke all on function content.count_waiting_ask(text, integer, text, text, text, text, text) from public, anon, authenticated, service_role;
grant execute on function content.count_waiting_ask(text, integer, text, text, text, text, text) to family_app;
