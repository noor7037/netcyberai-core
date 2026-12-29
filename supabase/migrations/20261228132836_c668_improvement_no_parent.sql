-- C668: the improvement tables' own refusal of a parent's session (the parent rules, C230-D). Their staff policies already
-- let no parent in; this names the refusal on each table, as every other table has it.
create policy improvement_groups_no_parent on public.improvement_groups as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy improvement_members_no_parent on public.improvement_members as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
create policy improvement_answers_no_parent on public.improvement_answers as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent')
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');
