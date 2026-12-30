-- C680: the fewest children who must sit both tests for a group's agreed points to be judged (founder, 30 Dec 2026).
-- Agreed with the points and fixed with the group: there is no update right on it, so it cannot be changed after a
-- result is seen. A group made before this has 1, which is how it was judged until now.
alter table public.improvement_groups
  add column min_children smallint not null default 1 check (min_children between 1 and 40);
