-- C566 (admission autofill): the office photographs a child's admission document (a birth certificate, a previous
-- school's TC or report card, a parent's ID) and the admission form's empty fields are filled for the office to check,
-- through the new gateway workload admissions.document_read (src/lib/ai/platform.ts). Its control.ai_profiles row,
-- shaped as students.register_ocr's (W21-M5): no provider here, so it runs on exams.read_pages's chain (the registry's
-- chainFrom) until Control sets its own. It reads a child's name, date of birth and address, so it carries a child's
-- words: only a provider cleared for minors may serve it (the trigger on control.ai_profiles, C368, and the platform's
-- own check on the whole chain). Until this row exists the app reads the photo with the capture OCR (tesseract) only.
--
-- The office's request runs as app_user, which reads only the school profiles (C284, C349, C363, W21-M5, C546). The
-- new profile joins that list. No new table, function or grant; nothing of the document is stored by the reading (the
-- fields go back to the office's form; the photo is kept only when the office chooses, as a captured document).

insert into control.ai_profiles (profile_id, provider_id, model, prompt_version, carries_child_words, max_output_tokens)
values ('admissions.document_read', null, null, 'v1', true, 1200)
on conflict (profile_id) do nothing;

alter policy ai_profiles_staff_read on control.ai_profiles
  using (profile_id in ('copilot.draft', 'parent_ai.home_help', 'exams.read_pages', 'exams.mark', 'exams.write_questions', 'students.register_ocr', 'school_agent.plan', 'admissions.document_read'));
alter policy ai_profiles_staff_only on control.ai_profiles
  using (profile_id in ('copilot.draft', 'parent_ai.home_help', 'exams.read_pages', 'exams.mark', 'exams.write_questions', 'students.register_ocr', 'school_agent.plan', 'admissions.document_read')) with check (false);
