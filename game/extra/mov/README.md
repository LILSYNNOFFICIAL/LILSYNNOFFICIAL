# /game/extra/mov (owner 2026-12-07 5:26 PM PT)

The special scene at the second house on the left going east on E Dayton Ave from Van Ness (secret Fresno map, Level 1002).

- `EXTRA.jpg` is the placeholder picture shown there now.
- Put the movie here as `EXTRA.mp4`. The game checks for `/game/extra/mov/EXTRA.mp4` each time the scene opens and plays it in place of the picture when it exists. No code change needed.
- Export it as MP4 (H.264 video, AAC audio). A .mov file renamed to .mp4 may play only in Safari.
- This folder is outside the publish copy (`game/dev/tools/publish.sh` never touches it).
