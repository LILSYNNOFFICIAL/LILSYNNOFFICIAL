# Design decisions — made by Hark, delegated by owner 2026-12-05 4:09 AM PT
Owner said: "figure out the logic yourself - have it make sense." Each item below is labeled PROPOSED→ADOPTED (Hark, delegated). Owner can overrule any line.

1. ~~Opening: breakfast scene removed;~~ (superseded by owner answer 31: breakfast table, which the game follows) she gives the golden-cross necklace in the studio (follows CREATIVE_DIRECTION, top authority).
2. Shadow Man and the Dragon follow through the portal (they are the pursuers; keeps stakes).
3. The Pink Cello still opens the portal (existing canon kept).
4. Bow: the duck steals the yellow bow; LIL SYNN recovers it from the duck in the final realm, just before the reunion, so he arrives with her gift in hand.
5. Microphone removed from combat entirely. Thunder Mic and Mic Mace are renamed to non-mic music weapons (no story change).
6. Mana: refills slowly over time and in bursts from defeated enemies and collected broken hearts.
7. Starting area attack = existing Shockwave.
8. Class choice at level 10. Names approved: Bladesinger, Starbow Ranger, Maestro, Echo Guardian.
9. Cat: when knocked out he stays down 12 minutes (within 10–15), then returns on his own; no manual instant revive.
10. Realms: keep the existing nine named realms from the README bible; the four suggested names are not canon (CREATIVE_DIRECTION says suggestions are not canon).
11. Fewer mobs, every fight escapable. Yes.
12. Shadow Man first boss fight at player level 5 (short, escapable); full fight later. **2026-12-18 (Hark design, owner may change):** stays the built Level 1 test, player Lv 3 gate.
13. Attic paper: press-and-HOLD to slowly unfold the paper; releasing early folds it back. Reading completes only on a full hold.
14. "Reverie-like" = the soft, matte, clay look the owner dislikes. Fixed by the materials pass (step 1).
15. Dialogue may be polished; every story event preserved.
16. Training song: "I Did It Again" plays once ever (saved in save data), then random tracks.
17. Health stays hearts; cat heal = half a heart.
18. ~~Remove collecting many bows → mana.~~ **Superseded 2026-12-18 (Hark):** this line was Hark's delegated proposal, not the owner's words; the owner's own spec (README 3.3 / 4.3 / 6.5, and New Game+ 3.11 step 5 where bows into mana unlocks The Wish) keeps it, and the game has it. The yellow bow itself stays the single meaningful gift.
19. Home: autumn colors, studio upstairs.
20. Attic explorable early; the emotional letter reading unlocks near the end.
21. ROSIE: keep as built (separate playthrough as Her); also reachable from the pause menu.
22. Shadow Man rises from the studio floor right after the fight. Kept.
23. Admin lives at game/admin/ (only exception to game/dev).
24. Hark deploys admin edge functions + migration in Supabase; Stripe stays TEST.

Owner confirmations 2026-12-05 4:11 AM PT:
- Duck takes her bow, Shadow Man wakes portal, she trips on a rock and falls in (CD, confirmed).
- Ending order (owner, 4:12 AM PT, replaces his 4:11 version): he defeats HIMSELF first, then the Purple Dragon at her tower as the last fight, then reunion (bow returned), then the Rescue You (Acoustic) concert. NOTE: this overrides CD Part 9 'the dragon is not the final boss'; update CD/README section D when docs are next edited.
- Owner 4:13 AM PT: both final fights are real, playable boss fights (him vs himself, then him vs the Purple Dragon), NOT cut-scenes. Cut-scenes and dialogue happen around and throughout them and the whole game.
- Owner 4:16 AM PT ("thats genius"): ADOPTED — every broken heart collected unlocks a few bars of Rescue You (Acoustic); at the concert the full song is the one the player rebuilt. Owner wants more ideas like this added; but README work comes first.
- PROPOSED (Hark, 4:14 AM PT, not yet canon): self-fight phases test Shadow Man's lessons; final "stupid" line → choose sorry vs strike; she helps in the Dragon fight from the tower via the bow; the duck took the bow so he'd earn it and returns it after the self-fight.

25. Duck and bow (owner 2026-12-05 1:36 PM PT): the duck takes the yellow bow off the Girl while she chases it at the end of training (CD 7.1 order). README §3.4 updated.
26. Admin location (owner 2026-12-05 1:50 PM PT): build at game/dev/admin (replaces decision 23's game/admin). Spec in README "Admin panel".

## Owner answers 2026-12-05 4:53 PM PT (training map + house conflicts)
| # | Question | Owner answer |
|---|---|---|
| 27 | Lighting for Level 0 (house refs are dusk; rule says daytime almost always) | **"TWILIGHT AT DAWN."** Sun just over the horizon, rose-gold sky, violet shadows. Level 0 only; the daytime rule still holds for the realms. |
| 28 | Hidden doors: 7 or the README's list | **"Follow the readme. I want hidden doors as well."** Use README §3.x home list (Cellar, Hearth Room, Library, Pantry, Studio Vault, Wardrobe, Song Room, Attic, Rooftop), each behind a hidden door. The "7 hidden doors" line in README is superseded. |
| 29 | Studio upstairs or ground floor | **Upstairs.** |
| 30 | Portal: Shadow Man opens it and she trips in, or it pulls her in | **Both.** Shadow Man activates it, she trips on the rock, the black portal pulls her in. |
| 31 | Gift location | **Breakfast table**, then he goes to the studio, she follows, they argue (as README). |
| 32 | 150k triangle / 80 draw-call budget | **No cutting.** Owner did not know about a limit; wants density, carried by lighting, fog, shading. Treat 150k as a target, not a reason to remove content; use instancing, impostors and LOD instead. |
| 33 | Her mode code | **YELLOW DRESS.** **ROSIE and MESS retired** "until I know what I want it to do". |
