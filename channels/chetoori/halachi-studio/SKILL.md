---
name: halachi-studio
description: Produce, revise, inspect or prepare Persian حالا چی؟ reels for @halachi.farsi in the REEL project. Use for its episode ideas, scripts, Three.js scenes, narration, Foley, local review, Instagram handoff or saved insights.
---

# Hala Chi

Run from the REEL project (on this Mac, /Users/mansour/Downloads/Projects/REEL). Read channels/chetoori/AGENTS.md and the relevant sections of channels/chetoori/channel.md. Use `node reel.mjs halachi tools` to discover commands and docs/HALACHI.md for input formats. Operate these tools yourself. Answer in conversational Persian unless asked otherwise.

- Start with `list` or `inspect ID`. Use the latest reviewed matching draft. Distinguish an idea, a film with technical QA, and an actual published post. Respect a request to only evaluate a story or list available films.
- For a new episode, research the real mechanism when needed. Write the Persian mystery, storyboard and Instagram copy using the `template` output. Preserve the user's story during revisions. Use `template NEW --from OLD` to keep old cuts intact and reuse unchanged voice. Use existing assets on the workshop set where appropriate. Implement a dedicated scene for a new mechanism that needs one.
- `check FILE`, then `save FILE`. Inspect the budget, hook and continuity. Use `prepare ID --through listen`, then `prepare ID --through preview`. Review the sound and images before the final build. Resolve missing takes with the offline Foley library. Paid Gemini and Lyria generation are separate choices. Check task authorization before opting in, and never retry an uncertain paid request blindly.
- Continue with `prepare ID`, then `review ID`. Inspect the actual frames, listen to the final mix and read per-scene voice scores. Check the first and last scenes closely. Reuse valid checkpoints, especially on the M1 Pro. Use `reel foley SLUG --remix` for audio-only variations. Keep renders sequential and low priority.
- Stop at draft delivery unless the user asked to publish. For an authorized post verify the destination, exact cut, caption, cover and prior posts. Use `handoff`, `claim ID`, then `verify ID LEASE` for the local package. Share via the authorized Instagram surface with portrait framing and sound on. A local package or an upload spinner is not a publication receipt. Match the live profile and permalink before `posted`. On uncertainty use `issue` and reconcile before retrying. Record only observed metrics.
