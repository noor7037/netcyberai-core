-- C654: the server voice's audio for PUBLISHED lesson text, kept so it is spoken at once and never made twice.
--
-- A private bucket. Each object is named by the SHA-256 of the provider, model (which names the voice), language and the
-- words (src/lib/family/voice-cache.ts), so it holds no family, child or account, and there is no index table. Only
-- published book, Tech Lab and Draw text is ever stored: a tutor's answer, a call's line, a live English reply or a
-- chapter made from a parent's upload is never written here. Only the server reaches it (the storage door,
-- src/lib/storage/supabase-file-storage.ts); no policy on storage.objects names it, so no browser key can read or list it.
--
-- Data only (storage.buckets), no table, grant or policy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('family-voice-cache', 'family-voice-cache', false, 3145728, array['audio/mpeg', 'audio/wav'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
