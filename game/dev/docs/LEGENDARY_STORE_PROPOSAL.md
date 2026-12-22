# Legendary sets + premium forge-card rows (README 8.4): game side DONE, Supabase rows PROPOSED (not inserted)

Hark design, owner may change. Nothing here has been run on Supabase or Stripe. The owner must OK the prices first.

## Game side (README 203)
- js/gear.js KNOWN: three legendary sets (offline stats; a catalogue row's own stats win).
  - rth_legend_neon_king (LIL SYNN, wears the LIL Legend look): +20% set damage, block cap 70%, +3 max hearts, dash cooldown -15%.
  - rth_legend_midnight_crown (LIL SYNN, wears the Royal Gold look): +15% set damage, +15% magic, +3 max hearts, 6% defense.
  - rth_legend_starlight_her (HER): +25% magic, 8% magic defense, +3 max hearts, +15% mana regen.
- stats.costume unlocks the Wardrobe look on purchase (js/wardrobe.js, online-ui.js); who = lil / girl gates the stats by character (js/gear.js).
- Premium forge-card rows: already client-ready since 2026-12-09 (online-ui.js applyBoost stats.forge_card); SQL is in docs/FORGE_STORE_TODO.md.

## Proposed rows (README 8.4 band 1,000,000+ SYN; 500 SYN = $1)
```sql
insert into public.shop_items (id, game, active, featured, name, description, kind, price_syn, consumable, is_new, hot, stats)
values
 ('rth_legend_neon_king','classic',true,1,'Legendary Set · Neon King','Full legendary outfit for LIL SYNN with the LIL Legend look.','outfit',1000000,false,true,true,'{"who":"lil","costume":"lillegend","tier":"Legendary","set_damage_pct":20,"block_cap_pct":70,"max_hearts":3,"dash_cooldown_pct":-15}'::jsonb),
 ('rth_legend_midnight_crown','classic',true,0,'Legendary Set · Midnight Crown','Royal Gold look, crown and velvet coat for LIL SYNN.','outfit',1250000,false,true,false,'{"who":"lil","costume":"royalgold","tier":"Legendary","set_damage_pct":15,"magic_pct":15,"max_hearts":3,"defense_pct":6}'::jsonb),
 ('rth_legend_starlight_her','classic',true,0,'Legendary Set · Starlight (HER)','Her starlit mage set.','outfit',1500000,false,true,false,'{"who":"girl","tier":"Legendary","magic_pct":25,"magic_def_pct":8,"max_hearts":3,"mana_regen_pct":15}'::jsonb)
on conflict (id) do update set name=excluded.name, description=excluded.description, price_syn=excluded.price_syn, stats=excluded.stats, active=excluded.active;
```
