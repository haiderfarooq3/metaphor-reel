# metaphor-reel

A free Claude Code skill that makes short vertical videos in code: **one idea, told twice**. First as a bright 3D picture
of a metaphor, then named and proven on a black stage with a stick figure, line art and big type that lands on the
spoken word.

![contact sheet of the example piece](docs/contact-sheet.jpg)

- Copy formulas for all 16 beats, a flow template and a beat-by-beat visual map (see `SKILL.md`)
- `lint`: checks the script and beats against the rules before you record anything
- `check`: one PASS or FAIL for the script rules, sources, words (no gambling, betting or crypto), safe zones, overlaps,
  crisp frames, and for the finished file its size, length, black and frozen frames, loudness, captions and a contact sheet
- three.js for the picture act, Canvas 2D for the stage, Phonon for the voice (or Kokoro), whisper.cpp for word timing, a synthesized
  bed, ffmpeg for the encode. No paid APIs, no stock footage, no downloaded art or music

## Install

```
git clone https://github.com/haiderfarooq3/metaphor-reel ~/.claude/skills/metaphor-reel
cd ~/.claude/skills/metaphor-reel && npm install && npx playwright install chromium
node bin/metaphor-reel.mjs voice --setup
node bin/metaphor-reel.mjs doctor
```

You also need ffmpeg, and whisper.cpp with `ggml-base.en.bin` in `~/.cache/whisper`. `voice --setup` installs the narrator, Phonon, once
(free, about 100 MB with its model; it needs Python 3.9 or newer). `doctor` prints the fix for anything that is missing.

## Make the example

```
node bin/metaphor-reel.mjs new my-piece
node bin/metaphor-reel.mjs lint my-piece
node bin/metaphor-reel.mjs voice my-piece
node bin/metaphor-reel.mjs check my-piece
node bin/metaphor-reel.mjs export my-piece my-piece.mp4
```

The example (`examples/six-wells`) is about task switching: "Dig six wells with one shovel."

## The voice

The narrator is [Phonon](https://huggingface.co/gradium/phonon-31m-en), a small open voice model that runs on your own CPU. It reads English only. The model and its voices are Apache 2.0, so you can use them in paid work too.

- `Miles`: drops low and comes back up. For stories, twists, how things work
- `Preston` (the default here): low, steady, clear. For facts, numbers, news, documentary
- `Juniper`: a warm woman's voice. For gentle and personal stories
- `Sterling`: a showman. For old newsreels, ads
- `Micah`: bright and quick. For light, funny videos

Pick one with `--voice Preston`, or put `"voice": "Preston"` at the top of `voice/script.json`. The older Kokoro voices still work: name one (`--voice am_michael`) or add `--engine kokoro`. A script that already names a Kokoro voice keeps it. A line that isn't in English goes to Kokoro too, which reads it with English sounds.

MIT licensed. See `NOTICE.md` for the open source projects it uses.

Want one made for your product or channel instead? [Pick a style and say what it's for](https://haiderfarooq.dev/content?style=metaphor-reel#start). Or ask for [a style of your own](https://haiderfarooq.dev/content?style=own#start), as finished videos or as a skill like this one.
