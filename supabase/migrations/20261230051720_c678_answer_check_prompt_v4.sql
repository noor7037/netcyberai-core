-- C678: the answer check reads with prompt v4 (v1's marking rule with the newer rule for corrections). Until the code that
-- has v4 is live, an unknown version falls back to the newest the code knows, so the order of the two does not matter.
update control.ai_profiles set prompt_version = 'v4' where profile_id = 'family.answer_check' and prompt_version = 'v3';
