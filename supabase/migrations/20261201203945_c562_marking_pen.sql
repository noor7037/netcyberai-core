-- C562: AI marking checks a copy as a teacher does, with a red pen. Each question's AI result keeps the pen marks the
-- marker drew for it (src/lib/marking/parse.ts penMarks): a tick, a cross, a circle round a misspelt word with the right
-- spelling, an underline under a wrong word or fact with its correction, a caret where a word is missing, a strike through
-- an extra word, each on one page picture of the script with its box. Provisional like every AI mark: the teacher sees
-- them on the page and approves the marks; the pen never sets a mark. A list of at most 12 objects, checked here as well.
alter table public.marking_marks add column ai_pen jsonb not null default '[]'
  check (jsonb_typeof(ai_pen) = 'array' and jsonb_array_length(ai_pen) <= 12 and pg_column_size(ai_pen) <= 16384);
