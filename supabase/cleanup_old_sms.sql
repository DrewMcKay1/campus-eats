-- Optional cleanup for the earlier Campus Eats Twilio/SMS setup.
-- Run in the Supabase SQL Editor if you already applied its SMS migration.

-- Unschedule the old job if pg_cron is installed and the job exists.
do $$
begin
  if to_regclass('cron.job') is not null then
    execute $cleanup$
      select cron.unschedule(jobid)
      from cron.job
      where jobname = 'campus-eats-daily-meal-text'
    $cleanup$;
  end if;
end $$;

-- Remove only SMS-specific database objects from the old setup.
drop function if exists public.claim_daily_meal_text(uuid, date);
drop table if exists public.daily_meal_text_log;

-- If the old SMS Cron SQL was also run, its Vault entries can be removed with:
-- delete from vault.secrets
-- where name in ('campus_eats_daily_text_project_url', 'campus_eats_daily_text_cron_secret');
