# LIL SYNN: Broken Hearts (classic)

## Training (Level 0)

A short, hand-made Neon Playground run before Level 1. Shadow Man gives one prompt at a time, and the next prompt appears once the player has done the current one:

1. Move (WASD / arrows, or the left thumb on touch)
2. Look (drag to turn the camera, mouse wheel to zoom)
3. Jump onto a platform
4. Double jump
5. Dash
6. Collect 3 broken hearts
7. Follow the cat to a hidden kitten (cat token)
8. Cross a shadow pool on the platforms (hazard)
9. Break a wisp (dash into it or stomp it) to open the gate
10. Pause and resume (Esc / P, or the II button)
11. Step into the portal

- On a fresh save, PLAY offers the training first (TRAIN or SKIP TRAINING). Players who already have progress go straight to their level.
- You can replay it any time with **TRAINING** on the main menu.
- Training never touches level progress. It only sets `training: "done" | "skipped"` in the save.

## Secret codes

- Codes only work from the **main menu**. Press **CTRL**, or tap the faint ✦ in the bottom-left corner of the title card on touch. They never work during gameplay or from the pause menu.
- Codes are case-insensitive, and extra spaces don't matter (`lil   synn` = `LIL SYNN`).
- Unlocks are saved as `cheats: {…}` in the existing save (`lsbh_save_v1`). Older saves load with the new fields set to defaults. A code never deletes or resets progress. An unknown code shows a friendly message and changes nothing.
- Codes for things this game doesn't have are still accepted, with the message "This one unlocks in the full game: Road To Her."

| Code | Effect in Broken Hearts |
| --- | --- |
| `ROSIE` | Unlocks all 369 levels and every cat-token reward (max hearts, all dash trails, Cat Dash). The Level 369 sword is in Road To Her. |
| `LIL SYNN` | Your dash gets a blade's edge and breaks wisps from further away. The Level 5 magic sword is in Road To Her. |
| `YELLOW DRESS` | Saved, then shows the full-game message (the girl is playable in Road To Her). |
| `SHADOW MAN` | Doubles your maximum hearts for the whole game. |
| `CELLO` | Pink Cello: press **C** (or ♫ on touch) for a pink shockwave that shatters every wisp within 9 m. 10-minute cooldown, which survives a page reload. |
| `PINK` | Starts the Lost Microphone quest with the cat (a saved flag; the quest itself continues in Road To Her). Gives no reward. |
| `JARRED` | Saved, then shows the full-game message (the exclusive costumes are in Road To Her). |
| `GOD MODE` | Invincibility. Enter it again to turn it off. |
| `INFINITE HEARTS` | Your last half-heart never breaks. Enter it again to turn it off. |
| `BOSS MASTER` | Opens every boss level in Level Select for replay. |
| `LOST KITTENS` | The cat points to the hidden cat-mission items first. |
| `PURPLE RAIN` | Pink and purple magic dash trail. |
| `CAT DAD` | A tiny gold crown for the cat. |
| `MEOW` | Giant cat until the page is reloaded. |
| `PINK MAGIC`, `SONIC BOOM`, `CROWN`, `BLACK CAT`, `GALAXY`, `WINGS`, `UNDERWATER`, `FAST LANE`, `MUSIC BOX`, `PINK STORM`, `369`, `GOLDEN TICKET`, `STAGE LIGHTS`, `ACOUSTIC`, `SHADOW HUNTER`, `HEADLINER`, `ENCORE`, `SYNTIENT`, `LIL LEGEND` | Accepted with "This one unlocks in the full game: Road To Her." |

## Beating the game, for Road To Her

When the player defeats the final Level 369 boss for real, the game writes this localStorage key on the same origin (lilsynn.com):

```
lilsynn.classicCleared = {"cleared":true,"at":"<ISO date>","tokens":<cat tokens>}
```

The ending screen then shows: "Something waits for you at the start of Road To Her." Road To Her reads the key to play its secret opening cut-scene.

The key is **not** written if any of these are true: ROSIE or BOSS MASTER was ever used, a gameplay cheat is on (GOD MODE, INFINITE HEARTS, SHADOW MAN, CELLO, LIL SYNN), or the URL has `?dev=1` or `?level=`.
