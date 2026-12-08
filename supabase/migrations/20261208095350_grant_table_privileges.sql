-- =========================================================
-- Migration 4: Give logged-in users access to our tables
-- RLS policies still decide which rows each person can touch.
-- =========================================================

grant usage on schema public to authenticated;

grant select, update                 on public.profiles        to authenticated;
grant select, insert, update, delete on public.courses         to authenticated;
grant select, insert, update, delete on public.modules         to authenticated;
grant select, insert, update, delete on public.lessons         to authenticated;
grant select, insert, delete         on public.enrollments     to authenticated;
grant select, insert, delete         on public.lesson_progress to authenticated;