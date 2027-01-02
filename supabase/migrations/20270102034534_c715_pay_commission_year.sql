-- C715: the fee year in which the school applies a new pay commission. Haryana's limit on a yearly fee rise is then the
-- CPI plus 10, not plus 5 (rule 158(9), as changed on 24 December 2026). The year's own label is kept, not a yes or no,
-- so the higher limit never carries over into the next year. Written by the principal or the school admin only, as the
-- rest of the row (compliance_config_changed_by_office).
alter table compliance_config
  add column pay_commission_year text check (char_length(btrim(pay_commission_year)) between 1 and 30);
