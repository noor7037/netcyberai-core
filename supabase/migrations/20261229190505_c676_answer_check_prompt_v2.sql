-- C676: the answer check reads with prompt v2 (a correction must quote the child's own wrong words). Until the code that
-- has v2 is live, an unknown version falls back to the newest the code knows, so the order of the two does not matter.
update control.ai_profiles set prompt_version = 'v2' where profile_id = 'family.answer_check' and prompt_version = 'v1';
