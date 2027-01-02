-- C721: a school can be on its real board.
--   1. public.boards gains one examination board for each state that has its own, and NIOS, IB and Cambridge. The id of
--      a state's board is st- and the state's code as the app writes it (IN-CT gives st-ct, IN-OR gives st-or). Names
--      are as the board or the Council of Boards of School Education prints them. Delhi, Sikkim and the other places
--      whose schools sit another board's examinations get no row of their own. Rows are only added (C213).
--   2. content.boards gains the same state boards (ST-CT), so a syllabus can be brought in for one. A parent never sees
--      these rows: "our state's board" and the child's state reach them (C263).
--   3. A new school whose form said "State board" starts on the board of its state, and one that said IB on IB. Schools
--      that exist are left as they are: Control sets theirs.
--   4. Two grade tables, each copied from a current official document that prints every band and the pass mark: Gujarat
--      and Tripura. Other boards get theirs in Control when their document is read; until then the school enters its own.
--   5. CBSE's own table from its 2026-27 curriculum replaces the one copied from 2025-26, whose C2 was printed as 45-50
--      and left 41 to 44 with no grade. A school that saved its scheme keeps it, and is told a newer one exists.

-- 1.
insert into public.boards (board_id, name) values
  ('st-ap', 'Board of Secondary Education, Andhra Pradesh'),
  ('st-as', 'Assam State School Education Board'),
  ('st-br', 'Bihar School Examination Board'),
  ('st-ct', 'Chhattisgarh Board of Secondary Education'),
  ('st-ga', 'Goa Board of Secondary and Higher Secondary Education'),
  ('st-gj', 'Gujarat Secondary and Higher Secondary Education Board'),
  ('st-hp', 'Himachal Pradesh Board of School Education'),
  ('st-hr', 'Board of School Education Haryana'),
  ('st-jh', 'Jharkhand Academic Council'),
  ('st-jk', 'Jammu & Kashmir Board of School Education'),
  ('st-ka', 'Karnataka School Examination and Assessment Board'),
  ('st-kl', 'Kerala Board of Public Examinations'),
  ('st-mh', 'Maharashtra State Board of Secondary and Higher Secondary Education'),
  ('st-ml', 'Meghalaya Board of School Education'),
  ('st-mn', 'Board of Secondary Education, Manipur'),
  ('st-mp', 'Board of Secondary Education, Madhya Pradesh'),
  ('st-mz', 'Mizoram Board of School Education'),
  ('st-nl', 'Nagaland Board of School Education'),
  ('st-or', 'Board of Secondary Education, Odisha'),
  ('st-pb', 'Punjab School Education Board'),
  ('st-rj', 'Board of Secondary Education, Rajasthan'),
  ('st-tg', 'Board of Secondary Education, Telangana'),
  ('st-tn', 'Directorate of Government Examinations, Tamil Nadu'),
  ('st-tr', 'Tripura Board of Secondary Education'),
  ('st-up', 'U.P. Board of High School & Intermediate Education'),
  ('st-ut', 'Uttarakhand Board of School Education'),
  ('st-wb', 'West Bengal Board of Secondary Education'),
  ('nios', 'National Institute of Open Schooling (NIOS)'),
  ('ib', 'International Baccalaureate (IB)'),
  ('caie', 'Cambridge International Education')
on conflict do nothing;

-- 2.
insert into content.boards (board_id, name_en, name_hi)
select upper(b.board_id), b.name, h.name_hi
  from public.boards b
  left join (values
    ('st-br', 'बिहार विद्यालय परीक्षा समिति'),
    ('st-ct', 'छत्तीसगढ़ माध्यमिक शिक्षा मण्डल'),
    ('st-hp', 'हिमाचल प्रदेश स्कूल शिक्षा बोर्ड'),
    ('st-hr', 'हरियाणा विद्यालय शिक्षा बोर्ड'),
    ('st-jh', 'झारखण्ड अधिविद्य परिषद्'),
    ('st-rj', 'माध्यमिक शिक्षा बोर्ड, राजस्थान'),
    ('st-up', 'माध्यमिक शिक्षा परिषद्, उत्तर प्रदेश'),
    ('st-ut', 'उत्तराखण्ड विद्यालयी शिक्षा परिषद')
  ) as h (board_id, name_hi) on h.board_id = b.board_id
 where b.board_id ~ '^st-[a-z]{2}$'
on conflict do nothing;

-- 3.
create or replace function public.schools_board_rules() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    -- A new school starts on the board its form named: CBSE, ICSE or IB, or for "State board" the board of its state,
    -- when that state has one.
    if new.board_id is null then
      new.board_id := (
        select b.board_id from public.boards b
         where b.board_id = case new.board::text
           when 'CBSE' then 'cbse'
           when 'ICSE' then 'cisce'
           when 'IB' then 'ib'
           when 'STATE' then 'st-' || lower(substr(new.jurisdiction, 4))
         end
      );
    end if;
    new.board_set_by := null;
    new.board_set_at := case when new.board_id is null then null else now() end;
    return new;
  end if;
  if new.board_id is distinct from old.board_id then
    if current_user = 'app_user'
       or (current_user = 'nca_super' and coalesce(current_setting('app.current_role', true), '') <> 'super_admin') then
      raise exception 'NetCyberAI records the school''s board, in Control' using errcode = 'insufficient_privilege';
    end if;
    new.board_set_by := nullif(current_setting('app.current_user_id', true), '')::uuid;
    new.board_set_at := now();
  else
    -- Who set the board and when are written by this trigger only.
    new.board_set_by := old.board_set_by;
    new.board_set_at := old.board_set_at;
  end if;
  return new;
end $$;
revoke all on function public.schools_board_rules() from public, anon, authenticated, service_role;

-- 4.
insert into public.board_presets (board_id, level, source_title, source_url, source_read_on, bands, pass_mark, notes)
select 'st-gj', 'SSC (Class 10)', 'SSC result booklet, March 2026 (Gujarat Secondary and Higher Secondary Education Board)',
  'https://www.gsebeservice.com/assets/news/SSC%20March%202026%20Result%20Booklet.pdf', date '2027-01-02',
  '[{"from": 91, "to": 100, "grade": "A1", "meaning": null},
    {"from": 81, "to": 90, "grade": "A2", "meaning": null},
    {"from": 71, "to": 80, "grade": "B1", "meaning": null},
    {"from": 61, "to": 70, "grade": "B2", "meaning": null},
    {"from": 51, "to": 60, "grade": "C1", "meaning": null},
    {"from": 41, "to": 50, "grade": "C2", "meaning": null},
    {"from": 33, "to": 40, "grade": "D", "meaning": null},
    {"from": 21, "to": 32, "grade": "E1", "meaning": "Needs to improve and qualify"},
    {"from": 0, "to": 20, "grade": "E2", "meaning": "Needs to improve and qualify"}]'::jsonb,
  33,
  '[{"about": "pass_mark", "text": "The booklet says a child needs at least grade D in a subject to qualify, and D starts at 33. It gives 20 percent for differently abled children."},
    {"about": "components", "text": "The booklet does not say how a subject’s marks are divided, so the school enters its own parts."},
    {"about": "general", "text": "The table is for Class 10. A school that uses another table for its younger classes changes it here."}]'::jsonb
where not exists (select 1 from public.board_presets where board_id = 'st-gj');

insert into public.board_presets (board_id, level, source_title, source_url, source_read_on, bands, pass_mark, notes)
select 'st-tr', 'Madhyamik and Higher Secondary', 'Regulations, 2020: Madhyamik Pariksha and Higher Secondary Examination (Tripura Board of Secondary Education)',
  'https://tbse.tripura.gov.in/sites/default/files/New-Regulation-on-admission-and-examination-for-Madhyamik-and-HS.pdf', date '2027-01-02',
  '[{"from": 91, "to": 100, "grade": "A1", "meaning": null},
    {"from": 81, "to": 90, "grade": "A2", "meaning": null},
    {"from": 71, "to": 80, "grade": "B1", "meaning": null},
    {"from": 61, "to": 70, "grade": "B2", "meaning": null},
    {"from": 51, "to": 60, "grade": "C1", "meaning": null},
    {"from": 41, "to": 50, "grade": "C2", "meaning": null},
    {"from": 33, "to": 40, "grade": "D", "meaning": null},
    {"from": 0, "to": 32, "grade": "E", "meaning": "Failed"}]'::jsonb,
  33,
  '[{"about": "pass_mark", "text": "Madhyamik: 33 percent in each subject, written and internal marks taken together. Higher Secondary: 33 percent separately in the written part and in the practical or internal part; the school sets a pass mark for each part for those classes."},
    {"about": "components", "text": "The parts of a subject’s marks differ by class and subject, so the school enters its own."}]'::jsonb
where not exists (select 1 from public.board_presets where board_id = 'st-tr');

-- 5.
insert into public.board_presets (board_id, level, source_title, source_url, source_read_on, bands, pass_mark, components, notes, replaces_preset_id)
select 'cbse', 'Classes IX-X', 'Secondary School Curriculum 2026–27, Part 1, Classes IX–X',
  'https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/Curriculum_SecP1_2026-27.pdf', date '2027-01-02',
  '[{"from": 91, "to": 100, "grade": "A1", "meaning": null},
    {"from": 81, "to": 90, "grade": "A2", "meaning": null},
    {"from": 71, "to": 80, "grade": "B1", "meaning": null},
    {"from": 61, "to": 70, "grade": "B2", "meaning": null},
    {"from": 51, "to": 60, "grade": "C1", "meaning": null},
    {"from": 41, "to": 50, "grade": "C2", "meaning": null},
    {"from": 33, "to": 40, "grade": "D", "meaning": null}]'::jsonb,
  33,
  old.components,
  '[{"about": "general", "text": "Section 3 of the document. The grading scale is its Table 9, which the school awards in Class IX."},
    {"about": "pass_mark", "text": "The document asks for “33% marks separately in external and internal assessments” and also says it is worked out on the combined total. This preset sets 33 percent of the subject total; a pass mark for each part is left to the school."},
    {"about": "bands", "text": "The document prints no grade for marks below 33."},
    {"about": "grades", "text": "Class X grades are positional: eighths of all the Board’s passed candidates. A school cannot compute them, and they rank children, so this preset does not offer them."}]'::jsonb,
  old.preset_id
  from public.board_presets old
 where old.board_id = 'cbse' and old.level = 'Classes IX-X'
   and not exists (select 1 from public.board_presets newer where newer.replaces_preset_id = old.preset_id);
