-- Lets the new production database start the live site's scheduled jobs (docs/56, stage B; C723). The secret is made
-- inside the database and stays there: nobody sees it, and the app reads only its digest (jobs_runner_secret_digest()).
-- Running it again keeps the same secret. Until the switch the live site refuses these calls, because it still reads the
-- old database's digest; from the switch on it refuses the old database's.
-- It is run again just before the switch: the jobs that piled up while nobody did them are thrown away. Only in a
-- database without a school or a family, where no job can be about anyone.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'jobs_runner_url') then
    perform vault.create_secret('https://www.netcyberai.com/api/jobs/run', 'jobs_runner_url');
  end if;
  if not exists (select 1 from vault.secrets where name = 'jobs_runner_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'jobs_runner_secret');
  end if;
  if not exists (select 1 from public.schools) and not exists (select 1 from family.accounts) then
    delete from public.jobs;
  end if;
end $$;
