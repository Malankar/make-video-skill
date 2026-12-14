# Handoff prompt

Give the user the block below to paste into any existing chat. That chat writes the brief and hands it to
`/make-video`. Replace nothing; the chat fills it in.

```
I want an explainer video about what we've been working on in this chat. Please write a video brief and hand it off.

1. Write the brief as a Markdown file at ~/Desktop/video-briefs/<short-slug>.md (create the folder if needed), with these sections:
   - Title, and a short slug (lowercase-with-dashes)
   - Goal: what the viewer should understand or be able to do after watching
   - Audience: who watches, what they already know, and which terms they will NOT know
   - Length: target in minutes (default 2 to 3)
   - Key messages: the 3 to 6 points the video must land, in order
   - Facts: every number, name of a system, rule or step the video will state, each with where it came from (file:line, doc link, ticket). Only facts you have verified in this chat or its sources. Mark anything unverified as "unverified".
   - Example: one concrete example the video can follow from start to finish
   - Terms to explain in plain English
   - Visuals: diagrams, flows, comparisons or screens that would help
   - Do not include: people's names, customer data, secrets, internal-only details, anything else to keep out
   - Voice: "Kokoro" (the default)
   - Output folder: default ~/Desktop/<slug>-video/
   - Open questions: anything you could not settle
2. Do not put passwords, tokens, API keys, cookies or customer personal data in the brief. Use placeholders such as cam@example.com if an email must appear.
3. Hand off: tell me to open a new Claude Code chat, switch it to Sonnet with /model sonnet, and run: /make-video ~/Desktop/video-briefs/<short-slug>.md
   Video chats use Sonnet because Opus uses plan limits much faster.
4. Reply with the brief's path and a 3-line summary of it.
```
