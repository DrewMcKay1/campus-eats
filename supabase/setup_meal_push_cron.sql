-- Run once AFTER deploying send-meal-push and setting MEAL_PUSH_CRON_SECRET.
-- Replace YOUR_PROJECT_REF and the secret placeholder before running.

create extension if not exists pg_cron;
create extension if not exists pg_net;
create extension if not exists supabase_vault with schema vault;

-- Before running this SQL, create these three secrets in Database > Vault:
--   campus_eats_meal_push_project_url  = https://YOUR_PROJECT_REF.supabase.co
--   campus_eats_meal_push_cron_secret  = the exact MEAL_PUSH_CRON_SECRET Edge Function secret
--   campus_eats_meal_push_api_key      = the server-side Supabase Secret API key or legacy service_role key
-- Use the Vault UI to enter secrets rather than including credentials in SQL text.

select cron.unschedule(jobid)
from cron.job
where jobname = 'campus-eats-meal-push';

select cron.schedule(
  'campus-eats-meal-push',
  '* * * * *',
  $$
    select net.http_post(
      url := (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'campus_eats_meal_push_project_url'
      ) || '/functions/v1/send-meal-push',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'campus_eats_meal_push_api_key'
        ),
        'x-meal-push-secret', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'campus_eats_meal_push_cron_secret'
        )
      ),
      body := '{}'::jsonb
    ) as request_id;
  $$
);
