-- C561: school books. A school that teaches from a publisher's book (not the board's NCERT book) gets that book in every
-- part of the product: the Family app's Study, the syllabus map, and AI answer-sheet marking. A book is one reusable
-- entry: the next school that uses the same book adopts it, with no new work.
--
--   1. content.book_refs: one row per chapter of a school book: the book's own words (lesson text, its Hindi, the word
--      list, the exercises) with NetCyberAI's answer key. The publisher's text is kept only here: never in the public
--      repository, never in a child's lesson (those are NetCyberAI's own words), never sent whole to a browser.
--      Control (nca_super) writes it. A school's staff reach it only through school_book_ref() below, and only for a book
--      their school adopted (use in the course of instruction and in examinations, Copyright Act 1957 s.52(1)(i)).
--   2. public.school_books: the book a school reads for a class level and subject (one per pair). Set by Control or the
--      school's office; read by the school's staff and, for their own children's school, its linked guardians.
--   3. syllabus_units.book_key: the book chapter a unit comes from, so a marking question tied to a unit leads to its
--      chapter; source 'book' marks units written from a book.
--   4. public.school_book_ref(book, chapter): the one door to a book's reference inside a school's own session.

-- 1.
create table content.book_refs (
  book_id     text not null check (book_id ~ '^[a-z]{2,8}\.[a-z0-9]{2,16}$'),
  chapter_no  smallint not null check (chapter_no between 1 and 60),
  chapter_key text not null unique check (chapter_key ~ '^u\.c[0-9]{2}\.[a-z_]{2,30}\.[a-z0-9]{2,16}\.ch[0-9]{2}$'),
  title       text not null check (char_length(title) between 1 and 200),
  ref         jsonb not null check (jsonb_typeof(ref) = 'object' and pg_column_size(ref) <= 262144),
  updated_at  timestamptz not null default now(),
  primary key (book_id, chapter_no)
);
alter table content.book_refs enable row level security;
alter table content.book_refs force row level security;
revoke all on content.book_refs from public, anon, authenticated, app_user, family_app;
-- Control only (nca_super bypasses row security; this grant is its only right here). No policy: no other role reads it.
grant select, insert, update, delete on content.book_refs to nca_super;

-- 2.
create table public.school_books (
  school_id   uuid not null references schools(school_id),
  class_level smallint not null check (class_level between -2 and 12),
  subject     text not null check (subject ~ '^[a-z_]{2,30}$'),
  book_id     text not null check (book_id ~ '^[a-z]{2,8}\.[a-z0-9]{2,16}$'),
  set_by      uuid,
  set_at      timestamptz not null default now(),
  primary key (school_id, class_level, subject)
);
revoke all on public.school_books from public, anon, authenticated, app_backend;
grant select, insert, update, delete on public.school_books to app_user, nca_super;
alter table public.school_books enable row level security;
alter table public.school_books force row level security;
create policy school_books_tenant_isolation on public.school_books for all
  using (school_id = (current_setting('app.current_tenant_id', true))::uuid)
  with check (school_id = (current_setting('app.current_tenant_id', true))::uuid);
-- The school's office chooses its books; teachers and guardians only read them.
create policy school_books_office_insert on public.school_books as restrictive for insert
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'super_admin']));
create policy school_books_office_update on public.school_books as restrictive for update
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'super_admin']))
  with check (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'super_admin']));
create policy school_books_office_delete on public.school_books as restrictive for delete
  using (current_setting('app.current_role', true) = any (array['principal', 'school_admin', 'academic_coordinator', 'super_admin']));
-- A linked guardian reads the books of a school where one of their children studies with core-records consent on the
-- school's ledger (latest decision granted; a test school's fictional children need none, as syllabus_units), and writes none.
create policy school_books_no_parent on public.school_books as restrictive for all
  using (coalesce(current_setting('app.current_role', true), '') <> 'parent'
         or exists (select 1 from public.students s join public.parent_student_map m on m.student_id = s.student_id
                     where m.parent_id = nullif(current_setting('app.current_user_id', true), '')::uuid
                       and s.school_id = school_books.school_id
                       and (exists (select 1 from public.schools sc where sc.school_id = s.school_id and sc.is_test_fixture)
                            or (select c.granted from public.consent_ledger c
                                 where c.student_id = s.student_id and c.purpose = 'core_records'
                                 order by c.created_at desc limit 1))))
  with check (coalesce(current_setting('app.current_role', true), '') <> 'parent');

-- 3.
alter table public.syllabus_units add column book_key text
  check (book_key is null or book_key ~ '^u\.c[0-9]{2}\.[a-z_]{2,30}\.[a-z0-9]{2,16}\.ch[0-9]{2}$');
alter table public.syllabus_units drop constraint syllabus_units_source_check;
alter table public.syllabus_units add constraint syllabus_units_source_check check (source in ('school', 'library', 'book'));

-- 4. A chapter's reference (or every chapter's, when p_chapter is null), for the staff of a school that adopted the book.
--    Read as the owner, so the tenant and the role are checked here, from the session's own settings.
create function public.school_book_ref(p_book text, p_chapter smallint default null)
returns table (chapter_no smallint, chapter_key text, title text, ref jsonb)
language sql stable security definer set search_path = public, pg_temp as $$
  select r.chapter_no, r.chapter_key, r.title, r.ref
    from content.book_refs r
   where r.book_id = p_book
     and (p_chapter is null or r.chapter_no = p_chapter)
     and coalesce(current_setting('app.current_role', true), '') in ('principal', 'school_admin', 'academic_coordinator', 'teacher')
     and exists (select 1 from public.school_books b
                  where b.school_id = nullif(current_setting('app.current_tenant_id', true), '')::uuid
                    and b.book_id = r.book_id)
   order by r.chapter_no
$$;
revoke all on function public.school_book_ref(text, smallint) from public, anon, authenticated, service_role;
revoke all on function public.school_book_ref(text, smallint) from app_user, nca_super;
grant execute on function public.school_book_ref(text, smallint) to app_user;
