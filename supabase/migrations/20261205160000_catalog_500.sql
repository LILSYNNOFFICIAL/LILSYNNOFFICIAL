-- LIL SYNN: ROAD TO HER — catalogue expansion to 500 items (owner 2026-12-05 7:39 + 8:03 AM PT: "500 items").
-- Deterministic and idempotent: re-running updates the same ids. Generated rows use id prefix 'g5_'.
-- Every generated item points at one of the existing store art files (stats.art) tinted by stats.hue, until
-- per-item art exists. Her items: accessories, bows and hair only; she ALWAYS wears the yellow dress (never a dress item).
-- Owner: remove Neon Visor. Boots and gear carry real stats (bigger than +6%).
update public.shop_items set active = false where id = 'bh_shades_neon_visor';

do $$
declare
  styles text[] := array['Rose Gold','Midnight','Aurora','Ember','Frost','Nebula','Velvet','Chrome','Sakura','Thunder','Prism','Obsidian','Solar','Lunar','Crystal','Cosmic','Neon Rose','Golden Hour','Ocean','Starlit'];
  hues int[]    := array[330,250,160,15,195,280,300,0,340,55,120,270,40,220,180,265,320,35,200,290];
  tiers text[]  := array['Common','Rare','Epic','Legendary','Mythic'];
  tprice bigint[] := array[4000,15000,40000,100000,250000];
  -- family: id prefix | kind | slot | base name | art | stat key | stat per tier | who | count
  fam text[][] := array[
    ['boots','clothing','feet','Boots','bh_cloth_neon_boots','move_speed_pct','5','lil','40'],
    ['kicks','clothing','feet','Sneakers','bh_cloth_neon_boots','dodge_pct','4','lil','30'],
    ['hood','clothing','top','Hoodie','bh_cloth_galaxy_hoodie','max_hearts','1','lil','30'],
    ['jkt','clothing','top','Jacket','bh_cloth_chrome_bomber','block_pct','5','lil','30'],
    ['jeans','clothing','legs','Joggers','bh_cloth_chrome_bomber','stamina_pct','6','lil','30'],
    ['shade','sunglasses','face','Shades','bh_shades_nebula_gold','crit_pct','4','lil','30'],
    ['frame','sunglasses','face','Frames','bh_shades_heart_frames','syn_from_hearts_pct','6','lil','20'],
    ['chain','accessory','neck','Chain','bh_acc_crown_chain','card_cooldown_pct','-4','lil','30'],
    ['ear','accessory','ear','Earring','bh_acc_star_earring','mana_regen_pct','6','lil','20'],
    ['ring','accessory','hand','Ring','bh_acc_star_earring','damage_pct','4','lil','20'],
    ['cap','accessory','head','Cap','bh_acc_crown_chain','xp_pct','6','lil','20'],
    ['set','outfit','outfit','Costume','bh_outfit_midnight_prince','set_damage_pct','6','lil','40'],
    ['mount','mount','mount','Mount','bh_mount_pink_wolf','speed_mult','0.25','lil','40'],
    ['blade','weapon','weapon','Blade','bh_wpn_heartsteal_blade','damage_pct','12','lil','20'],
    ['staff','weapon','weapon','Staff','bh_wpn_supernova_bow','damage_pct','11','lil','10'],
    ['elix','boost','boost','Elixir','bh_boost_guardian_elixir','heal_hearts','1','lil','20'],
    ['hbow','accessory','hair','Hair Bow','bh_acc_star_earring','mana_regen_pct','6','girl','20'],
    ['hair','accessory','hair','Hair-Up Style','bh_acc_crown_chain','crit_pct','4','girl','10'],
    ['hjwl','accessory','neck','Necklace','bh_acc_crown_chain','magic_pct','6','girl','10'],
    ['hear','accessory','ear','Earrings','bh_acc_star_earring','magic_pct','5','girl','10'],
    ['hshoe','clothing','feet','Slippers','bh_cloth_neon_boots','move_speed_pct','5','girl','10'],
    ['hwand','weapon','weapon','Wand','bh_wpn_supernova_bow','magic_pct','12','girl','10']
  ];
  f text[]; i int; n int; t int; s int; per numeric; val numeric; price bigint; nm text; st jsonb; ord int := 0; total int := 0;
begin
  for k in 1..array_length(fam,1) loop
    n := fam[k][9]::int;
    for i in 1..n loop
      s := ((i - 1) % 20) + 1;               -- style
      t := least(5, ((i - 1) / 4) % 5 + 1);  -- tier cycles Common..Mythic
      if fam[k][2] in ('mount','outfit','weapon') then t := least(5, t + 1); end if;
      per := fam[k][7]::numeric;
      val := case when fam[k][6] = 'speed_mult' then round(1.2 + per * t, 2) else per * t end;
      price := tprice[t] * (case fam[k][2] when 'mount' then 2 when 'outfit' then 2 when 'weapon' then 2 when 'boost' then 0.1 else 1 end)
               + (i * 37 % 9) * 100;
      nm := styles[s] || ' ' || fam[k][4] || case when i > 20 then ' II' else '' end;
      st := jsonb_build_object(fam[k][6], val, 'slot', fam[k][3], 'tier', tiers[t], 'art', fam[k][5], 'hue', hues[s], 'who', fam[k][8]);
      if fam[k][2] = 'clothing' or fam[k][2] in ('sunglasses','accessory') then st := st || '{"cosmetic":true}'::jsonb; end if;
      if fam[k][2] = 'outfit' then st := st || jsonb_build_object('max_hearts', least(3, t), 'block_cap_pct', 65); end if;
      if fam[k][2] = 'weapon' then st := st || jsonb_build_object('max_level', 15); end if;
      if fam[k][2] = 'boost' then st := st || jsonb_build_object('heal_hearts', t); end if;
      ord := ord + 1;
      insert into public.shop_items (id, game, kind, name, description, price_syn, stats, icon, hot, sale, is_new, was_price, featured, active, sort)
      values ('g5_' || fam[k][1] || '_' || lpad(i::text, 2, '0'), 'classic', fam[k][2], nm,
              tiers[t] || ' ' || lower(fam[k][4]) || case when fam[k][8] = 'girl' then ' for Her (she always keeps the yellow dress).' else ' for LIL SYNN.' end,
              case when i % 10 = 3 then (price * 0.8)::bigint else price end, st, null,
              (t >= 4 and i % 7 = 0), (i % 10 = 3), (i <= 2), case when i % 10 = 3 then price end, case when t = 5 then 70 else 0 end, true, 1000 + ord)
      on conflict (id) do update set kind = excluded.kind, name = excluded.name, description = excluded.description,
        price_syn = excluded.price_syn, stats = excluded.stats, hot = excluded.hot, sale = excluded.sale, is_new = excluded.is_new,
        was_price = excluded.was_price, featured = excluded.featured, active = true, sort = excluded.sort;
      total := total + 1;
    end loop;
  end loop;
  raise notice 'generated % items', total;
end $$;
select count(*) as active_items from public.shop_items where game = 'classic' and active;
