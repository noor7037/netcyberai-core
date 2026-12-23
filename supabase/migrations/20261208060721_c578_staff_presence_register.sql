-- C578: a school may take staff attendance by the office's register instead of the location check-in.
--
-- staff_presence_config.mode:
--   location  the person's own check-in at the school's pinned point (C572, unchanged); the office corrects a day.
--   register  the principal or school admin marks each person's day; nobody checks in, no point is needed, and the
--             sign-in gate cannot be on. The nightly close writes approved leave only: a day the office has not
--             marked stays "not marked" and is never written as absent (so no pay is cut for a day nobody marked).
--
-- Only the table's checks change: the rows the office writes are the C572 office rows (source 'office', with the
-- marker's id and a reason), under the same row level security policies.

alter table staff_presence_config
  add column mode text not null default 'location',
  add constraint staff_presence_config_mode check (mode in ('location', 'register'));

alter table staff_presence_config drop constraint staff_presence_config_needs_point;
alter table staff_presence_config
  add constraint staff_presence_config_needs_point check (not enabled or mode = 'register' or point_lat is not null);

alter table staff_presence_config drop constraint staff_presence_config_gate_needs_on;
alter table staff_presence_config
  add constraint staff_presence_config_gate_needs_on check (not login_gate or (enabled and mode = 'location'));
