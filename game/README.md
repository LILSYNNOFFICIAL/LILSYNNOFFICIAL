# /game: LIL SYNN games hub

- `/game/` : Road To Her coming-soon page (poster + story).
- `/game/classic/` : **LIL SYNN: Broken Hearts** (369 levels, training Level 0, secret codes). Details: `game/classic/README.md`.
- `/game2/` : Road To Her rebuild in progress. Full plan and handoff: **`game2/GAME-BIBLE.md`** (read that first).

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
- ❓ Open: is the purple dragon the same as the final-boss **Pink Dragon**, or a second dragon? Which music video is the bench/water flashback? How many yellow bows calm her? Does the normal path's bow → mana stay small-scale (regular mana only)?
