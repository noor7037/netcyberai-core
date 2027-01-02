-- C720: the subjects added for every board are open to every child where Control already opens the main subjects (the
-- founder, 2 January 2027: every subject free for now). A list that opens only a few subjects is a choice and is left
-- as it is. Nothing is added to the checked-explanations-only list.
update control.settings s
   set value = s.value || (
         select coalesce(jsonb_agg(n.id order by n.place), '[]'::jsonb)
           from unnest(array[
             'mathematics', 'science', 'evs', 'social_science', 'english', 'hindi', 'sanskrit', 'hindi_b',
             'physics', 'chemistry', 'biology', 'accountancy', 'business_studies', 'economics', 'history', 'geography',
             'political_science', 'computer_science', 'informatics_practices', 'information_technology', 'artificial_intelligence', 'computer_applications', 'psychology', 'sociology',
             'biotechnology', 'home_science', 'fine_arts', 'physical_education', 'assamese', 'bengali', 'gujarati', 'kannada',
             'malayalam', 'marathi', 'odia', 'punjabi', 'tamil', 'telugu', 'urdu', 'bodo',
             'dogri', 'garo', 'kashmiri', 'khasi', 'konkani', 'maithili', 'manipuri', 'mizo',
             'nepali', 'santali', 'sindhi', 'arabic', 'persian', 'french', 'german', 'physical_science',
             'agriculture', 'commerce', 'statistics', 'philosophy', 'music', 'general_knowledge', 'moral_science'
           ]) with ordinality as n (id, place)
          where not s.value ? n.id
       ),
       updated_at = now()
 where s.key = 'family.open_subjects'
   and jsonb_typeof(s.value) = 'array'
   and s.value ?& array['mathematics', 'physics', 'accountancy'];
