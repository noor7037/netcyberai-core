-- C650: a child's state is optional. The parent's first screen no longer asks for it; only the state board needs one,
-- because that board's syllabus is the state's own. A child on any other board may have no state (null); the Schemes,
-- Exams and Future lists then show the all-India items only, until the parent adds the state in the child's details.
-- The state format check stays: a state that is given is still IN-XX.

alter table family.children alter column state_code drop not null;

alter table family.children add constraint children_state_board_needs_state check (board_id <> 'STATE' or state_code is not null);
