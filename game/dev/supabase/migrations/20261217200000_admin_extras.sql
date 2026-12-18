-- ROAD TO HER admin extras (README 168, Hark design, owner may change): error log viewer, access-code management, optional two-step (MFA) enforcement.
-- Run once in the Supabase SQL editor. Safe to re-run.
create table if not exists public.error_log (id bigserial primary key, created_at timestamptz not null default now(), user_id uuid, kind text, message text, stack text, area text, build text, ua text);
alter table public.error_log enable row level security;   -- no policies: only the security-definer functions below touch it
create index if not exists error_log_created_idx on public.error_log (created_at desc);

-- the game reports an error (anonymous allowed; trimmed; global cap of 120 reports a minute so it can never be flooded)
create or replace function public.rth_log_error(p_kind text, p_message text, p_stack text, p_area text, p_build text, p_ua text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if (select count(*) from error_log where created_at > now() - interval '1 minute') >= 120 then return; end if;
  insert into error_log (user_id, kind, message, stack, area, build, ua) values (auth.uid(), left(coalesce(p_kind, 'error'), 40), left(coalesce(p_message, ''), 500), left(coalesce(p_stack, ''), 1500), left(coalesce(p_area, ''), 60), left(coalesce(p_build, ''), 40), left(coalesce(p_ua, ''), 200));
  delete from error_log where created_at < now() - interval '30 days';
end $$;

create or replace function public.admin_error_log(p_limit int) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  return jsonb_build_object('groups', coalesce((select jsonb_agg(g) from (select message, kind, count(*) as n, max(created_at) as last_seen, min(created_at) as first_seen, count(distinct user_id) as players, max(area) as area, max(build) as build, max(stack) as stack
      from error_log where created_at > now() - interval '7 days' group by message, kind order by max(created_at) desc limit least(greatest(coalesce(p_limit, 100), 1), 300)) g), '[]'::jsonb),
    'total_24h', (select count(*) from error_log where created_at > now() - interval '24 hours'));
end $$;
create or replace function public.admin_error_clear() returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); delete from error_log where true; perform admin_log('errors_cleared', null, null); return jsonb_build_object('ok', true); end $$;

-- access codes: extra codes (SHA-256 of the UPPERCASE code, computed in the admin page; the code itself is never stored) and revoked built-in hashes
create or replace function public.rth_access_codes() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select value from settings where key = 'access_codes'), '{"add": [], "revoke": []}'::jsonb) $$;

-- settings keys the admin may write: add access_codes + require_mfa
create or replace function public.admin_set_setting(p_key text, p_value jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check();
  if p_key not in ('maintenance', 'motd', 'access_codes', 'require_mfa') then return jsonb_build_object('ok', false, 'error', 'bad_key'); end if;
  insert into settings (key, value, updated_at) values (p_key, p_value, now()) on conflict (key) do update set value = excluded.value, updated_at = now();
  perform admin_log('setting', null, jsonb_build_object('key', p_key, 'value', case when p_key = 'access_codes' then jsonb_build_object('add', jsonb_array_length(coalesce(p_value->'add', '[]'::jsonb)), 'revoke', jsonb_array_length(coalesce(p_value->'revoke', '[]'::jsonb))) else p_value end));
  return jsonb_build_object('ok', true);
end $$;

-- optional two-step enforcement: once the owner turns "Require two-step" on (after enrolling an authenticator app), every admin RPC needs an aal2 session
create or replace function public.admin_check() returns void language plpgsql security definer set search_path to 'public' as $$
begin if not rth_is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  if coalesce((select (value->>'on')::boolean from settings where key = 'require_mfa'), false) and coalesce(auth.jwt()->>'aal', 'aal1') <> 'aal2' then raise exception 'mfa_required' using errcode = '42501'; end if;
  perform set_config('rth.admin', '1', true); end $$;

do $$ declare f text; begin
  foreach f in array array['rth_log_error(text, text, text, text, text, text)', 'admin_error_log(int)', 'admin_error_clear()', 'rth_access_codes()', 'admin_set_setting(text, jsonb)', 'admin_check()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; end loop;
  grant execute on function public.rth_log_error(text, text, text, text, text, text) to anon, authenticated;
  grant execute on function public.rth_access_codes() to anon, authenticated;
  grant execute on function public.admin_error_log(int) to authenticated;
  grant execute on function public.admin_error_clear() to authenticated;
  grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
end $$;
select 'ok' as admin_extras, (select count(*) from public.error_log) as errors, public.rth_access_codes() as codes;
