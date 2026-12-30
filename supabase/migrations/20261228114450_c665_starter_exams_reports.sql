-- C665 (founder, 2026-12-28, "Add to Starter"): exams and reports join the Starter plan.
--
-- Why: the money-back guarantee is measured by attendance and by the same students' exams (C664), on the page Growth so
-- far, which is part of Reports. A Starter school had neither exams nor reports, so it could not check a promise made
-- to it. Reports also brings the CSV downloads of the school's own data.
--
-- What does not change: prices, the plan features (the principal dashboard, staff leave and the rest stay in Growth),
-- and AI marking, which needs a monthly page limit that Starter does not have (src/lib/marking/context.ts).
--
-- 1. The plan row, audited 'billing.plan_changed' as C219 and C226 did.
-- 2. The schools already on Starter get both switches now, because the promise is to them too. Only switches the plan
--    itself set are touched: a module a person switched by hand, a free month's or a complimentary one is left as it is.
-- Additive, and safe to run again: a second run changes nothing and writes no audit row.

with was as (
  select plan_id, module_ids from plans where plan_id = 'starter' and not all_working_modules
), changed as (
  update plans p
     set module_ids = p.module_ids || array(
           select v.m from (values (1, 'exams'), (2, 'reports')) as v(n, m) where not (v.m = any (p.module_ids)) order by v.n
         ),
         updated_at = now()
    from was b
   where p.plan_id = b.plan_id and not (array['exams', 'reports'] <@ p.module_ids)
  returning p.plan_id, p.module_ids
)
insert into audit_log (school_id, actor_user_id, actor_role, event_action, target_type, target_id, before_state, after_state)
select null, null, null, 'billing.plan_changed', 'plans', c.plan_id,
       jsonb_build_object('module_ids', to_jsonb(b.module_ids)),
       jsonb_build_object('module_ids', to_jsonb(c.module_ids), 'by', 'c665: exams and reports in Starter (founder)')
  from changed c join was b on b.plan_id = c.plan_id;

insert into school_module_entitlements (school_id, module_id, enabled, source)
select s.school_id, m, true, 'plan'
  from school_subscriptions s, unnest(array['exams', 'reports']) as m
 where s.plan_id = 'starter'
on conflict (school_id, module_id) do update set enabled = true, updated_at = now()
  where school_module_entitlements.source = 'plan' and not school_module_entitlements.enabled;
