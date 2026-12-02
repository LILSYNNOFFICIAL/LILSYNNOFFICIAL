# /game: LIL SYNN games hub

- `/game/` : Road To Her coming-soon page (poster + story).
- `/game/classic/` : **LIL SYNN: Broken Hearts** (369 levels, training Level 0, secret codes). Details: `game/classic/README.md`.
- `/game2/` : Road To Her rebuild in progress. Full plan and handoff: **`game2/GAME-BIBLE.md`** (read that first).

## 📍 Status (2026-11-30 06:50 PST)
| Piece | State |
|---|---|
| `/game/` coming-soon page | ✅ live (poster, story chapters, character turnarounds; final boss now Purple Dragon) |
| Broken Hearts `/game/classic/` | ✅ Level 0 training (11 steps, Shadow Man), main-menu secret codes, classic-cleared flag for Road To Her (commit 8709460). Not browser-tested yet. Real-money store planned too (2026-12-02): see `game/classic/README.md` 7.10. |
| Broken Hearts next (Jarred, 2026-12-02 11:02 PT) | 1) **graphics update** (characters rebuilt in code to canon spec, push three.js harder), then 2) journal button to the top, walk/run feel, RUN button, HEADBUTT melee. Details: `game/classic/README.md` HANDOFF (5) items G, J1-J4. Broken Hearts uses no model files; the GLBs are for Road To Her. |
| Road To Her rebuild `/game2/` | 🔨 engine + meadow scaffold paused; 4 locked rigged characters ready. Plan: `game2/GAME-BIBLE.md` |
| Accounts (one login for both games) | 🔨 Supabase project created (Free, us-west-1). Sign-in: **Google + email only, no Apple**. One `saves` table, one row per player per game (`classic`, `roadtoher`); Road To Her reads the `classic` slot for a true clear. Only the public anon key in client code. |
| Login emails from contact@lilsynn.com | 🔨 Mail chain: Cloudflare DNS + Email Routing (inbound → Gmail); **Brevo** sends outbound (lilsynn.com authenticated, DKIM + DMARC pass, sender "LIL SYNN <contact@lilsynn.com>" verified, SMTP key made). **Still to do in Supabase:** custom SMTP, Site URL `https://lilsynn.com`, redirects `https://lilsynn.com/**` + `https://www.lilsynn.com/**`, confirm email provider. Blocked: Supabase dashboard password needs a reset. |
| Google sign-in | 📋 needs a Google Cloud OAuth client |
| SYN store + `/game/admin` | 📋 planned (section below) |

### Open questions for Jarred
1. How much SYN per price tier? (Gold = SYN, decided.)
2. Which music video is the bench / screaming-at-the-water flashback? How many yellow bows calm the girl?
3. Classic unlock: keep strict (any power code = no secret opening) or loosen?
4. "23 realms": names, or is it the 9 realms + secret worlds?
5. CELLO: 75% AoE (spec) or 30% attack with 10-min cooldown?
6. Purple Dragon render (Jarred) and Pink Whale model.
7. Supabase free tier pauses after 1 week of no activity; move to paid before launch?

## 🎬 Road To Her: opening, training and "The Wish" (Jarred, 2026-11-30) ✅ decided, 📋 to build

Two openings, picked at new-game start by reading the classic-cleared flag (`localStorage` key `lilsynn.classicCleared` = `{"cleared":true,"at":ISO,"tokens":n}`, written only by a true, no-power-code win over the Level 369 boss in Broken Hearts, `/game/classic/`; moves to the cloud `saves` table, slot `classic`, once accounts are live).

### Normal opening (classic NOT cleared)
1. LIL SYNN and the girl appear in the training land (Enchanted Meadow) out of nowhere. No kiss scene.
2. Training runs as normal (Shadow Man teaches every control, see B3.2).
3. The girl just follows LIL SYNN around, picks up **bows** for her hair and turns them into **mana** for him.

### Secret opening (classic cleared)
1. Cut-scene: LIL SYNN and the girl are about to kiss.
2. The **purple dragon**, ridden by **Shadow Man**, swoops in, stops the kiss and drops her in the training land. Training begins.
3. Chase phase during training: the girl really wants to kiss him and chases LIL SYNN.
   - If she reaches him it **damages his health**.
   - He **cannot attack her or damage her** in any way.
   - The only answer: throw **yellow bows** into her hair.
4. Enough yellow bows and she sits on a **bench and screams at the water** (a flashback to an old LIL SYNN music video), then she's calm.
5. When she turns bows into mana on this path, it unlocks **"The Wish"** (below).

### End of training (both paths)
- Shadow Man takes the girl: she's sucked into the portal as it turns **black**; the dragon goes through the black portal too.
- LIL SYNN can enter only when the portal turns **purple**. Then the main story starts.

### "The Wish" (classic-cleared reward)
- AoE ability, **3 uses per playthrough**, never refills.
- Deals **over 99,000,000 damage** to any target.
- The final boss (the dragon) has **80,000,000 HP**. Jarred: the boss is easy to beat with leveled weapons and gear (LIL SYNN's special upgrade menu) anyway; The Wish is the classic players' reward.

### Production notes
- Cut-scenes built in-engine with the locked rigged characters (matches gameplay). **Jarred will render the purple dragon** in Triverse and drop it in Drive.
- Needs: girl chase AI (follow + contact damage, invulnerable), yellow-bow throwable, bow-count calm trigger, bench + water flashback scene, portal color states (black → purple), The Wish ability with a 3-use counter in the save.
- ✅ The dragon is the **Purple Dragon** (final boss). There is no pink dragon; the pink creature is the **Pink Whale** (below).
- ❓ Open: Which music video is the bench/water flashback? How many yellow bows calm her? Does the normal path's bow → mana stay small-scale (regular mana only)?

## 🐋 The Pink Whale: travel hub (Jarred, 2026-11-30) ✅ decided, 📋 to build
Works like the airship in Final Fantasy: a home base you can always return to.

- **Unlock:** after beating **Level 30**, with a short cut-scene introducing the whale.
- **What it is:** a giant pink whale that swims from the ocean up into space. LIL SYNN travels between lands on its back or inside its mouth.
- **Getting there:** a "Pink Whale" option in the menu (or the map) returns you to it anytime after unlock.
- **Fast travel:** from the whale you can go to **any level you've already unlocked**, to replay it, beat extra content and earn extra stats.
- **Inside the whale:** side quests; fight little **starfish** and other creatures to level up weapons and gear.
- **Forge table:** forge items and add stats to weapons and gear, and make them **more durable** so they need less repair.
- **Magic Book:** unlocks once **all gear is level 30 at the same time**. Use it to raise stats or increase weapon and gear durability.
- **Look never changes:** leveling and forging change stats only; LIL SYNN's costume stays exactly the same.
- **Currency:** a new in-game currency pays for repairs, forging and upgrades. ❓ **Name: Jarred is choosing it.**
- This replaces the earlier "Dreaming Whale" idea as the whale's main role (the whale is pink).

## 💎 SYN currency, store and /game/admin (Jarred, 2026-11-30) 📋 planned, nothing built yet
**Updated 2026-12-02:** Broken Hearts (`/game/classic/`) gets a real-money store as well (spec in `game/classic/README.md` 7.10); both games share the Supabase accounts, Stripe flow and admin.

### SYN
- In-game currency (the Pink Whale currency). Buys forging materials, weapon and attack upgrades, gear upgrades, repairs.
- Earned in play, and buyable with real money.
- ✅ **Gold = SYN** (one currency). Looks like a **gold coin with a blue music note** on it.

### Real-money SYN packs
- Tiers: **$10, $20, $30, $50, $75, $100, $150, $200 … up to $500**. ❓ SYN amount per tier TBD.
- **All sales final** (stated at checkout and in the Terms).
- Plan: **Stripe Checkout** takes payment (Supabase does not process payments). A Stripe webhook → Supabase Edge Function verifies the payment and credits SYN to the player's row. SYN is only ever credited server-side, never by the game client.
- Every purchase and credit is written to a `ledger` table (who, how much, Stripe session id, time) so missing-SYN issues can be traced and fixed.

### /game/admin
- Sign-in: enter **contact@lilsynn.com** → Supabase sends a one-time random code to that inbox → enter the code → admin session. Only accounts with the `admin` role (contact@lilsynn.com) pass; anyone else gets nothing.
- Lists players: username/email, current level, gear and weapons with stats, health, SYN balance.
- Edit any of it; grant SYN, gold or items to anyone (for "didn't receive my SYN" issues, rewards, promos). Every admin change is logged in the `ledger`.
- All admin reads/writes go through Supabase Edge Functions that check the admin role. **No secrets or values in the repo or the page code.** Stripe secret key, webhook secret and Supabase service key live only in Supabase Edge Function secrets (and Vercel env vars if needed). The page ships only the public anon key.

### Launch promo
- The **first 5 players** who sign up and reach **Level 5** in Road To Her can be sent **100,000,000 SYN (gold)** by Jarred from the admin panel.

### Needs before building
1. Supabase dashboard access fixed (password reset) and accounts live (Google + email).
2. A **Stripe** account for LIL SYNN / SYNTIENT RECORDS (payouts to Jarred's bank).
3. Terms of Service update: virtual currency, all sales final, no cash value.
4. Gameplay systems that SYN spends on (forge, upgrades) built in `game2/`.
