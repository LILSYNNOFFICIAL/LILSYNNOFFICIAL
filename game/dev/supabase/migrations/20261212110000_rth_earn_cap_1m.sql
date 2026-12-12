-- ROAD TO HER: raise play-earn cap (owner 2026-12-12 2:58 AM PT: "1 million is cap")
-- 1,000,000 SYN per rolling 24 h per account from play; at most 10,000 SYN per call (PROPOSED).
create or replace function public.rth_earn(p_amount integer, p_source text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_used bigint; v_grant bigint; v_bal bigint;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_signed_in'); end if;
  if p_amount is null or p_amount < 1 then return jsonb_build_object('ok', false, 'error', 'bad_amount'); end if;
  if p_source is null or p_source !~ '^[a-z_]{2,24}$' then p_source := 'play'; end if;
  perform pg_advisory_xact_lock(hashtext('rth_earn:' || v_uid::text));
  select coalesce(sum(delta), 0) into v_used from syn_ledger
    where user_id = v_uid and reason like 'earn:%' and created_at > now() - interval '24 hours';
  v_grant := greatest(0, least(p_amount, 10000, 1000000 - v_used));
  if v_grant > 0 then
    insert into wallets (user_id, syn) values (v_uid, v_grant)
      on conflict (user_id) do update set syn = wallets.syn + excluded.syn, updated_at = now();
    insert into syn_ledger (user_id, delta, reason, game) values (v_uid, v_grant, 'earn:' || p_source, 'roadtoher');
  end if;
  v_bal := rth_balance(v_uid);
  return jsonb_build_object('ok', true, 'granted', v_grant, 'capped', v_grant < p_amount, 'syn', v_bal);
end $$;
