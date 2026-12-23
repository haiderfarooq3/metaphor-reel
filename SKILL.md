---
name: metaphor-reel
description: >-
  Make a 30 to 42 second vertical "one idea, told twice" video in code: a bright 3D picture of a metaphor first, then the
  idea named and proven on a black stage with a stick figure, line art and big type that lands on the spoken word. Use for
  psychology, habits, work, money sense, health and relationship ideas that can be shown as one physical picture. Includes
  the copy formulas, a beat-by-beat visual map, a script linter and a render check. Free and local.
---

# metaphor-reel

One idea, told twice. First as a physical picture the viewer can feel (Act 1, bright 3D, about 30% of the runtime). Then
the idea is named in the picture's own verb and proven on a black stage (Act 2). The picture does the arguing, so by the
time the subject is named the viewer already agrees.

Run everything through the CLI (`PR` = `node <skill>/bin/metaphor-reel.mjs`):

```
PR doctor                      every dependency, with the fix for anything missing
PR new <piece-dir>             copy the example piece (six-wells) to start from
PR lint <piece>                copy and beat rules. Must say 0 FAIL before you voice anything
PR voice <piece>               one take per line (the narrator, Phonon), word times from whisper.cpp
PR still <piece> shots s.jpg   a contact sheet, one frame per beat. Look at it
PR check <piece> [out.mp4]     one command, ends in CHECK: PASS or CHECK: FAIL. With the .mp4 it checks the file too
PR export <piece> out.mp4      checks the piece, renders 1440x2560 at -14 LUFS, checks the file, saves .srt + a contact sheet
```

A piece is four files: `voice/script.json` (the lines), `piece.json` (the beats), `story.js` (the 3D picture and the line
drawings) and `sources.md` (two links for the one fact). One render at a time.

## 1. Find the picture first

Do not start from the topic. Start from a picture that is the topic.

- It is one person doing one physical job that is built for more, or built wrong: carrying, filling, digging, rowing,
  pushing, climbing, watering.
- The flaw is visible in a still frame with the sound off (six holes and one shovel; a bucket with a hole; a ladder
  leaning on nothing).
- It has a number in it.
- It can stop, and stopping has a visible result. If nothing changes on screen when the person stops or switches, pick
  another picture.
- It is buildable from boxes, cylinders, balls and one toy person.

Then name the real subject in the picture's own verb ("most busy days are just walking between holes"). If the naming line
needs a new verb, the picture is wrong.

## 2. Copy formulas

Second person, present tense, 90 to 135 words, 8.5 words a sentence or fewer, no "I", no brand, no sell, no dashes.

| # | Role | Formula | Words |
|---|---|---|---|
| 1 | Hook | An order to the viewer plus the absurd condition. Verb first. The number is in it. | 9 or fewer |
| 2 | Cost | What that condition makes you do, step by step. | 11 or fewer |
| 3 | Worse | Time passes or the ground tilts. State the sad result as a plain measurement. | 11 or fewer |
| 4 | Hidden | Why nobody helps: what it looks like from outside. | 11 or fewer |
| 5 | Pivot | Say the picture was never the point. Do not name the subject yet. | 9 or fewer |
| 6 | Name | The real subject, in the picture's verb. One sentence. | 10 or fewer |
| 7-9 | Proof x3 | Three everyday moments in the same short shape, each ending on the same one-word refrain. The third adds "Again." | 7 or fewer each |
| 10 | Tie | "And every [refrain] is another [piece of the picture]." | 10 or fewer |
| 11 | Fact | One outside fact, hedged honestly (about, up to, one researcher estimates). The only long line. | 18 or fewer |
| 12 | Push | "So you [do more of it], [time] after [time]." | 8 or fewer |
| 13 | Stop | "Then one day you [stop or change one thing]." | 9 or fewer |
| 14 | Result | What the picture does now. The shortest line. | 7 or fewer |
| 15 | Turn | The kind verdict. The viewer was not the problem. | 9 or fewer |
| 16 | Ask | A question the viewer can answer in a comment, in the picture's words. | 9 or fewer |

The hook label (`piece.hook`) is a second hook: the viewer's own question in 4 words or fewer, shown top left for
all of Act 1 ("Why is nothing done?"). It is 78 px on a 1080-wide frame and shrinks to fit the width
(`hookPx`), the captions are 118 px (`captionPx`).

Honesty rules. The picture is a metaphor and is never presented as a fact. The one fact needs two sources in
`sources.md`, a hedge in the line and a citation on screen. If the number is somebody's estimate, the screen says so. No
medical or money advice. No gambling, lottery or crypto. Do not reuse a picture or a subject the channel already has.

## 3. Flow template (share of runtime)

| Part | Share | Beats |
|---|---|---|
| Act 1, the picture | 22% to 36% | hook, cost, worse, hidden, pivot |
| Name it | about 7% | name |
| Three proofs | about 14% | proof, proof, proof |
| Tie back | about 7% | tie |
| The fact | 10% to 13% | fact |
| Push, stop, result | about 17% | push, stop, result |
| Turn and ask | about 12% | turn, ask |

Every beat starts on the first word of its line. Pauses: 0.15 to 0.3 s between lines, 0.45 s before the result (the bed
goes silent on the stop beat; that silence is the punchline's set-up).

## 4. Visuals, matched beat by beat

Act 1 (bright daylight toy world, saturated colour, soft shadow, no haze):

| Beat | Shot | Rule |
|---|---|---|
| Hook | wide | Frame 0 shows the whole idea: person, object, the flaw. Nothing fades in. |
| Cost | close, then a second angle inside the same line | Show the exact noun being said. |
| Worse | top or far | The full scale of the problem in one frame. |
| Hidden | medium on the person | Effort from the outside. |
| Pivot | behind the person, slow push | The person looks at the whole thing. |

- A new angle on every line (the linter fails two equal shots in a row). 5 to 7 shots in the act, one cut every 1.5 to 2.3 s.
- Captions: one word on screen at a time, on its spoken time, centre, 73% down, heavy white with a dark outline. Only the
  picture noun of each line takes the accent colour (`key`).
- Each shot has one slow move (`kit.shot(from, to, u)`). Keep the person 35% to 70% of the frame height, except the top shot.
- Faces show the feeling: `strain` while the picture hurts, `tired` on the pivot. Set `"mood"` on a beat (`calm`, `happy`,
  `strain`, `tired`, `sad`, `wow`) or in a pose (`pose({ ..., mood: 'wow' })`) to change it. Show the face at least once in the act.

Act 2 (black stage, faint stars, one spotlight, thin floor line, white glowing line art, one accent colour):

| Beat | Screen |
|---|---|
| Name | No spotlight. The sentence builds word by word, left aligned, last word in the accent colour. The Act 1 object returns as line art (`icon`). |
| Proof x3 | Spotlight on. A stick figure acts the moment with one prop. The line sits small at the top, the refrain slams in big in the accent colour and the line dims. Chat bubbles stack up one per proof. |
| Tie | Red wash. Two lines, the second in accent. The line-art object, moving. |
| Fact | A big accent number, a small sub line, a simple pictogram (`grid`), a two-line citation at the bottom. |
| Push | Two lines, second in accent, a small counter chip. The object keeps moving. |
| Stop | White only. The bed is silent. The object changes state. |
| Result | The biggest type of the video, in accent, over the object's new state. |
| Turn | The whole stage turns warm (`tone: "warm"`). No accent colour any more. |
| Ask | Warm. The question in caps, its last words bigger. Hold for a second so it loops. |

- At most three text elements and ten words on screen. The accent colour is used once per beat. All text sits in the top
  third. The figure and the object own the middle. Nothing below 80% of the height.
- Headline words appear as they are spoken. An element with `at` appears on that spoken word.
- The stage has no camera cuts. Change comes from type, pose and prop, about one new screen state every 1.2 s.

## 5. Build a piece

1. `PR new <piece-dir>` and replace everything in the four files.
2. `voice/script.json`: one line per beat, `after` = the pause after it.
3. `piece.json`: `act1` beats `{ line, shot, key, role? }` (the last one has `"role": "pivot"`); `act2` beats
   `{ line, role, text[], fig?, prop?, icon?, state?, tone?, grid?, chip?, bubbles?, cite? }`. Text styles: `head`,
   `headAccent`, `big`, `bigInk`, `sub`, `subAccent`, `small`. Figure poses: `stand`, `hold`, `type`, `phone`, `look`,
   `walk`, `dig`, `slump`, `cheer`, `point`, `sit`.
4. `story.js`: `act1(T, kit)` builds the scene once with the kit (`ground`, `patch`, `tree`, `house`, `hill`, `cloud`,
   `person`, `box`, `cyl`, `ball`, `cap`, `cone`) and returns `frame(t, beat, u)`, which poses the person and sets the
   shot for `beat.shot`. `icons` holds the line drawings for the stage: each gets `env` (`ctx`, `glow`, `line`, `fig`,
   `POSES`, `FLOOR`, `U`, `t`, `u`, `state`, `ink`, `accent`, `F` = the figure's hands and head).
5. `sources.md`: the two links and an honest note about the fact.

### The voice

No Phonon yet? `PR voice --setup` installs it once (free, Python 3.9 or newer).

- **The narrator** is Phonon, a small voice model that runs on the CPU and reads English only. The default here is `Preston` at speed 1.12: low and steady, so the plain words of Act 2 land. Others: `Miles` (drops low and comes back up: stories, twists, how things work), `Juniper` (a warm woman's voice: gentle and personal stories), `Sterling` (a showman: old newsreels, ads), `Micah` (bright and quick: light, funny videos). Pick one with `--voice`, or put `"voice": "Juniper"` at the top of script.json; a line can have its own `"voice"` and `"speed"`. Phonon reads a year the way people say it (1849 is "eighteen forty-nine"); for a count, write 1,849 with the comma.
- **One line again:** `--only id1` keeps the voice of the lines around it, and `--seed 2` gives another reading. Put `"seed": 2` on that line in script.json to keep that reading when the whole script is read again.
- **Kokoro** still reads when a script or `--voice` names a Kokoro voice (`am_michael`, `af_heart`, `bm_george` ...), with `--engine kokoro`, when a line isn't in English (Kokoro then reads it with English sounds), and when Phonon isn't installed.

## 6. Check before anything is shown or uploaded

1. `PR lint <piece>` prints `0 FAIL`. It checks the hook, the word counts, "you" share, the role order, the three
   proofs and their refrain, the hedge and citation on the fact, the warm turn, the closing question, accent use, text
   load, and the words: nothing about gambling, betting or crypto, in English or Urdu, betting sites included. That can
   never be allowed: use other words. A game's name (Roblox, Minecraft, Fortnite) fails too, unless the piece is really
   about it: `"allow": ["Minecraft"]` in piece.json. The list is `tools/words.mjs`.
2. `PR still <piece> shots sheet.jpg`. Read the sheet at phone size with the sound off: does frame 1 show the flaw, can
   every stage beat be read in under a second, is the Act 1 object recognisable as line art?
3. `PR export <piece> out.mp4` does the rest: it checks the piece first (lint, the voice against the script, `sources.md`,
   the words, also in `title.txt`, `description.txt`, `caption.txt`, `tags.txt` and `pinned-comment.txt` next to the video,
   safe zones, overlaps, crisp frames, act share) and stops if anything fails, then renders, then checks the finished file
   (size, frame rate, length, black and frozen frames, -14 LUFS, true peak under -1 dBTP, clean start and end, clicks,
   captions against the script) and saves `out-sheet.jpg` next to it. The last line is `CHECK: PASS` or `CHECK: FAIL`
   (exit code 0 or 1). `PR check <piece> out.mp4` runs the same check on its own. `--force` renders a piece that fails.
4. Look at `out-sheet.jpg` before you call it done.

## Avoid

- Naming the subject before the pivot. A picture that needs explaining. Two ideas in one video.
- A fact with no hedge or no citation. A number presented as measured when it is an estimate.
- More than one accent colour. Text in the bottom fifth. Long holds with no new screen state.
- Copying anyone's picture, lines, characters or music. Every piece gets its own metaphor, its own script and its own drawings.
