---
name: make-video
description: Make a narrated explainer video (1080p MP4 with burned-in captions and an .srt) from a brief or from what was worked out in a chat. Slides and simple diagrams, light theme, Kokoro voice (free, offline). Use when the user says "/make-video", "make a video about this", "explainer video", "turn this into a video", passes a video brief path, or asks for "the video handoff prompt" to paste into another chat.
---

# Make video

Turns a topic into a 2 to 3 minute explainer: slides built with HTML and Playwright, a voiceover, captions,
assembled with ffmpeg. Everything runs on this Mac. The skill folder is `~/.claude/skills/make-video/`
(`SKILL_DIR` below). Run `npm install` there once (see README.md).

Reply to the user in plain, simple English, in full sentences, with a short example where it helps.

## Before you start: model and usage

One video takes about 50 to 70 model calls. Every call re-reads the whole chat, so on a smaller Claude plan one
video on Opus can use a large share of a 5-hour usage window. Sonnet uses much less and is good enough for this work.

- **If you are running on an Opus model** (your model id contains `opus`), tell the user first, in one short
  message: "This video chat is running on Opus, which uses your plan's limits much faster. Please switch to
  Sonnet: in Claude Code type `/model sonnet`. Then send me any message and I'll continue." Do not start
  step 1 until they switch, or until they say to keep Opus.
- On Sonnet or another model, go on without asking.
- Work in a fresh chat per video. If this chat already has a long, unrelated history, suggest starting a new
  chat with `/make-video <brief path>`.

## Which mode

- **"Give me the handoff prompt"** (or "the video prompt"): print the fenced block from
  `SKILL_DIR/handoff-prompt.md` exactly, so the user can paste it into another chat. Stop there.
- **A brief path or brief text was given** (usually `/make-video ~/Desktop/video-briefs/<slug>.md`): read it and
  go to step 1.
- **Asked to make a video about the current chat, with no brief**: write the brief yourself from this chat,
  using the sections in `handoff-prompt.md`, save it to `~/Desktop/video-briefs/<slug>.md`, then step 1.
- **Nothing to go on**: ask what the video is about and who will watch it, in one message.

## Rules (always)

- No real people's names unless the brief says they may appear. No personal or customer data; use placeholders
  like `cam@example.com`. No secrets, tokens, passwords or URLs with credentials.
- Never ask the user to paste a login token, cookie or a copied cURL into the chat. If anything needs one, they
  run it in their own Terminal and save to a file. If they paste one anyway, tell them to rotate it.
- Every fact on screen or in the voiceover must come from the brief's sources or be checked in the code or docs.
  If you can't verify a fact, leave it out or ask.
- Don't change files outside the project folder. Never overwrite another video's folder; pick a new one.
- Do not state promises about pricing, service levels or contracts in a video meant for customers; flag them to the user.
- `rm` may be aliased to interactive mode here: use `/bin/rm -f`.

## Step 1: Plan, explain the flow, ask

1. Read the brief and its sources. Check facts that will be shown (code constants, ticket, docs).
2. Create the project:
   `bash SKILL_DIR/scripts/new-project.sh ~/Desktop/<slug>-video <file-name-base> <brief.md>`
3. Write `storyboard.md` (a table: scene, what's on screen, what's said, about how long) and
   `narration.json`: a list of `{id, scene, text}` with ids `s01`, `s02`, … Optional `caption` holds the
   same words with quotes or styling for captions; `text` is what gets spoken.
   - Spoken length: about 160 words per minute for Kokoro at its default speed. 2 to 3 minutes is
     300 to 450 words.
   - Write for the ear: short sentences, one idea each, explain every term the audience won't know, follow
     one concrete example through the video (for example "Monday the reviewer fixes a line, Tuesday it comes
     back fixed").
   - Spell out numbers and symbols the way they should be said ("about four and a half seconds").
4. **Explain the flow to the user** as a short story, scene by scene: what they'll see and hear, and the
   estimated length. Show the full script. Then ask only the questions whose answers change the video, for
   example: a term the audience may not know, a fact you couldn't verify, the length if it runs over. If your app has a way to show long text in full, use it for the script.
5. **Wait for approval.** Do not build slides or record a voice before the user approves the script. Apply
   their changes and show the changed lines again if they were big.

## Step 2: Slides

1. Edit `slides.cjs` in the project. It already has the shared styles, `page()`, `pill()`, `icon.*`, `step()`
   and four example scenes (title, three cards, a flow, closing). Make one scene per narration id.
2. Build stages: give elements `data-s="1"`, `data-s="2"`, … and list one trigger word per stage in
   `triggers`. A trigger is the start of a word in that scene's `text`, matched in order; the stage fades in
   when the voice reaches that word. Pick words that are unique and come in order (include the punctuation if
   it helps, like `'Monday,'`).
3. Render stills only: `STILLS=1 node SKILL_DIR/scripts/build.cjs` from the project folder.
4. Look at the last stage of every scene (`build/slides/<id>-<last>.png`) with the Read tool. Fix overlap,
   wrapping, text under 24px, empty-looking slides (wrap content in `zoom:1.2`), and anything in the bottom
   190px where captions go. Repeat until all are clean.
   - Each screenshot costs usage. Look at one image per scene, fix every problem you see in one pass, and look
     again only at scenes you changed. Stop after three rounds and tell the user what is left.

## Step 3: Voice

**Kokoro:** `node SKILL_DIR/scripts/make-audio-kokoro.cjs` from the project folder (optional
arguments: voice, speed; default `af_heart 0.85`, a medium pace of about 160 words per minute; use `0.8` for slower, `1.0` for faster). Writes `audio-kokoro/`. It runs
the free Kokoro-82M model on this Mac with no network. If it says Kokoro is not set up, run
`bash SKILL_DIR/scripts/setup-kokoro.sh` once (needs internet; installs the locked packages in
`SKILL_DIR/kokoro/uv.lock` into `~/.cache/make-video/kokoro-venv` and downloads the model).

## Step 4: Build and check

1. `VOICE=kokoro node SKILL_DIR/scripts/build.cjs`. Output:
   `<name>-<voice>.mp4` and `.srt` in the project folder, plus `build/<voice>/timeline.json`.
2. `bash SKILL_DIR/scripts/check.sh <name>-<voice>.mp4 <voice>`, then look at
   `build/<voice>/check/sheet.png` with the Read tool. Check that each frame's caption belongs to its slide,
   reveals have happened, nothing overlaps.
3. Expect: 1920x1080 h264 + aac, loudness near −16 LUFS, no silences over 2 s.
4. If something is wrong, fix `slides.cjs` or `narration.json` and rebuild. A changed script line needs that
   scene's voice made again (run `make-audio-kokoro.cjs` again).

## Step 5: Report

Tell the user, in plain English:
- the video and `.srt` paths (as links) and the length, compared with the target;
- how it was made, in three or four steps;
- what you checked (frames, loudness, silences) and what you didn't: you did not listen to it, so ask them to
  play it once, especially names, foreign words and pacing. Reveal and caption timing is estimated from word
  positions, so it can be slightly early or late;
- anything still open (terms not explained, facts left out, length over target);
- that they can type `/usage` in Claude Code to see how much of their plan this video used.

Add a `README.md` to the project with how to rebuild (the commands above, with the voice used).

## Screen-recorded demos

This skill is built for slide explainers. A demo of a live app needs a browser recorded with Playwright
`recordVideo` in a persistent profile the user signs in to once, and real actions that may send emails or change
data. Plan those scenes with the user first, say exactly what each action will do, and ask before any action with
side effects.
