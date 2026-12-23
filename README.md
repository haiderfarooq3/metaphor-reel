# metaphor-reel

A free Claude Code skill that makes short vertical videos in code: **one idea, told twice**. First as a bright 3D picture
of a metaphor, then named and proven on a black stage with a stick figure, line art and big type that lands on the
spoken word.

![contact sheet of the example piece](docs/contact-sheet.jpg)

- Copy formulas for all 16 beats, a flow template and a beat-by-beat visual map (see `SKILL.md`)
- `lint`: checks the script and beats against the rules before you record anything
- `check`: one PASS or FAIL for the script rules, sources, words (no gambling, betting or crypto), safe zones, overlaps,
  crisp frames, and for the finished file its size, length, black and frozen frames, loudness, captions and a contact sheet
- three.js for the picture act, Canvas 2D for the stage, Kokoro for the voice, whisper.cpp for word timing, a synthesized
  bed, ffmpeg for the encode. No paid APIs, no stock footage, no downloaded art or music

## Install

```
git clone https://github.com/haiderfarooq3/metaphor-reel ~/.claude/skills/metaphor-reel
cd ~/.claude/skills/metaphor-reel && npm install && npx playwright install chromium
node bin/metaphor-reel.mjs doctor
```

## Make the example

```
node bin/metaphor-reel.mjs new my-piece
node bin/metaphor-reel.mjs lint my-piece
node bin/metaphor-reel.mjs voice my-piece
node bin/metaphor-reel.mjs check my-piece
node bin/metaphor-reel.mjs export my-piece my-piece.mp4
```

The example (`examples/six-wells`) is about task switching: "Dig six wells with one shovel."

MIT licensed. See `NOTICE.md` for the open source projects it uses.
