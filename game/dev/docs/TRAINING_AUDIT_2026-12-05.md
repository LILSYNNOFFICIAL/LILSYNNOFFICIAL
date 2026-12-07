# Training level and property audit (2026-12-05 11:50 AM PT)

Owner 11:45 AM PT: "Make sure you follow the readme exactly... I asked for all sorts of things."
This is every training/property ask in README §3.3, §3.4, §6.15 and CREATIVE_DIRECTION Part 6, 7, 11, 12,
checked against the code in `game/dev/js/` (grep + renders). Build in this order. Never mark IMPLEMENTED without renders/measurements.

## A. Outside property (CD 11.3)
| Ask | Status |
|---|---|
| Patio | PARTIALLY IMPLEMENTED (be5d29e, meadow-property.js, headless renders only) |
| Pool | PARTIALLY IMPLEMENTED (raised pool, solid; not swimmable) |
| Koi pond / water feature | PARTIALLY IMPLEMENTED (pond, koi, lily pads) |
| Garden | IMPLEMENTED earlier (buildGarden) |
| Meadows, grassy areas | IMPLEMENTED earlier |
| Mountains | PARTIALLY IMPLEMENTED 2026-12-05 3:20 PM (meadow-scenery.js ring; headless renders only) |
| Trails, dirt roads | PARTIALLY IMPLEMENTED 2026-12-05 3:20 PM (road + 4 trails painted in terrain; road visibility NEEDS INVESTIGATION; trails to the new training areas come with step 2) |
| Multiple training areas | PARTIALLY IMPLEMENTED 2026-12-06: combat ring (sand, ropes, gate, banners, dummies) + optional agility course (hurdles, beam, stumps, lookout deck) in js/meadow-grounds.js; water area (pool) and puzzle grove exist; headless renders only |
| Ducks wandering | PARTIALLY IMPLEMENTED (3 ambient ducks at the pond) |
| Morning glories, passion flowers, peonies, jasmine, rose varieties | PARTIALLY IMPLEMENTED 2026-12-05 3:20 PM (all five + 4 rose colours placed; headless renders only) |
| Weeping willow | PARTIALLY IMPLEMENTED |
| Japanese maples | PARTIALLY IMPLEMENTED (6) |
| Autumn foliage + seasonal lighting | PARTIALLY IMPLEMENTED (tree colours + autumn sun/sky/haze 2026-12-05 3:20 PM) |
| Autumn + Logan easter egg, subtle | PARTIALLY IMPLEMENTED (willow carving; close-up render not captured) |
| Isolated house, no neighbours | IMPLEMENTED (keep) |

## B. House (CD 11.1, 11.2): NOT IMPLEMENTED
Bigger multi-level house: downstairs bedroom, den, large living room, TV area, large fireplace, red carpets with gold trim, elegant furniture;
upstairs music studio (DAW monitors, MIDI keyboard, synth, mic, sound booth); attic (boxes, letters, papers, belongings, adoption storyline,
"Never Known", optional discovery with the Girl, open before training ends; cat brings a paper to LIL SYNN).
Tomb Raider-style exploration: books open secret passages, interaction doors, hidden rooms, secret objects, optional cutscenes, hidden rewards,
stat items, coins, lore, LIL SYNN song references, pink whale picture (foreshadow). The "hold-option interaction" from earlier docs must be found and kept (NEEDS INVESTIGATION).

## C. Lessons (README §6.15): 32 lessons exist in js/story.js; missing checks
| # | Lesson | Status |
|---|---|---|
| 6 | Explore: open a hidden door (fire, books, levers) | NOT IMPLEMENTED (needs house B) |
| 10 | Climb the vine wall | NEEDS INVESTIGATION ("vine" exists in meadow.js; climb mechanic not confirmed) |
| 11 | Crawl through a low passage | NOT IMPLEMENTED (icon only) |
| 12 | Swim the deep pool, dive for the Moon Pearl, air meter, climb out | NOT IMPLEMENTED |
| 17 | Puzzle: two stones and a lever | NOT IMPLEMENTED |
| others | present in story.js | verify each with a playthrough render |
CD 6.1: player must perform each action; Shadow Man acknowledges it; never permanently stuck. Also teach main menu, menus/navigation, inventory, target selection (check coverage).
CD 6.2: Shadow Man personality lines (mysterious, dry humour, encouraging). CD 6.3: optional exploration stays open (house, garden, pool, koi, training grounds, trails, hidden rooms).

## D. Foreshadowing (README §3.3)
Black note, shadowy figure + cat stare, dragon constellation, whale cloud, flickering portal stones: present in code (verify).
Flower wilts near Shadow Man: NOT IMPLEMENTED. Out-of-tune melody: NEEDS INVESTIGATION.

## E. Duck, bow, portal (README §3.4, CD 7.1)
CD 7.1 order: girl sees duck → chases → duck grabs bow → chews/pulls it off → she cries → Shadow Man activates portal → she trips over a rock → ...
README §3.4 differs (bow slips off as she follows the duck through). DECIDED by owner 2026-12-05 1:36 PM PT: "The duck takes bow, cuz she's chasing the duck at the end of training." Follow CD 7.1: the duck takes the bow off her. Code in js/story.js portal scene: NOT IMPLEMENTED yet (still the slip-off version).

## Order of work (proposed)
1. Flowers (5 kinds + rose varieties), mountains, dirt road + trails, autumn lighting.
2. Swim/dive pool + Moon Pearl + air meter; crawl passage; vine climb check; stones-and-lever puzzle; separate training areas.
3. House rebuild (B) with hidden door lesson 6 and attic.
4. Full playthrough renders of all 32 lessons on phone 800x360 and desktop.
