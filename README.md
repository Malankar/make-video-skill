# make-video

A Claude Code skill that turns a brief into a narrated explainer video. You get a 1080p MP4 with burned-in captions and a matching `.srt` file.

Everything runs on your own Mac. Slides are HTML rendered with Playwright, the voiceover is made with the free Kokoro-82M model (no network needed after setup), and ffmpeg puts it all together.

**Example:** the [ClaudeDictate explainer video](VIDEO-LINK-PLACEHOLDER) was made with this skill. (Link to be added once the video is published.)

## What it does

1. You give it a brief (goal, audience, key messages, facts, one example).
2. It writes a storyboard and a narration script, and waits for your approval.
3. It builds one slide per scene, with parts that appear as the voice reaches them.
4. It records the voiceover, builds the video and checks it (length, loudness, silences, a frame sheet).

## Requirements

- macOS on Apple silicon (Kokoro runs through MLX)
- [Claude Code](https://claude.com/claude-code)
- Node.js 18 or newer
- ffmpeg (`brew install ffmpeg`)
- [uv](https://docs.astral.sh/uv/) for the Kokoro voice (`brew install uv`)

## Install

```bash
git clone https://github.com/Malankar/make-video-skill ~/.claude/skills/make-video
cd ~/.claude/skills/make-video
npm install
npx playwright install chromium
bash scripts/setup-kokoro.sh   # one time, needs internet: sets up Kokoro and downloads the model
```

Start a new Claude Code session so it picks up the skill.

## Use

In Claude Code, on a Sonnet model (it uses far less of your plan than Opus):

```
/make-video ~/Desktop/video-briefs/my-topic.md
```

No brief yet? Ask Claude for "the video handoff prompt". Paste it into the chat where you did the work, and that chat will write the brief for you.

The skill will show you the full script and wait for your OK before it builds anything. The finished video and captions are written to `~/Desktop/<slug>-video/`.

## Notes

- Set `PLAYWRIGHT_MODULE` to a folder that contains `playwright` or `@playwright/test` if you want to use an existing install instead of `npm install`.
- You should always play the video once yourself. Slide reveals and caption timing are estimated from word positions, so they can be slightly early or late.
- Never put secrets, real people's names or personal data in a brief.

## License

MIT
