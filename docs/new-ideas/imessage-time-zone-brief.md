# Messages: the time difference next to a shared location

Date: 2026-11-30, revised 2026-12-02. Status: new idea, mock-up done as three SVG screens in `mockups/imessage-time-zone/` (open `index.html` from disk or on GitHub Pages; not served by `server.js`). PNG exports at 3x: `presentation/screenshots/imessage-time-zone/`. Concept video: `presentation/video/imessage-time-zone.mp4`. The SVGs are built for import into Figma, where each becomes editable layers.

This is a standalone concept mock-up of an Apple Messages feature. It is not part of YoCV, YoCard or YoVouch, and it is not a Yoma or GenU proposal. It lives in this repository because the Talent Finder mock-ups set the pattern for quick static mock-ups here. Every person, place and message in the mock-up is fictional.

## The idea in one paragraph

iOS 26 Messages already shows a shared location under the person's name: the conversation header is a floating glass capsule with the name on the first line and their city on the second. That capsule should also say how far ahead or behind you they are, right next to the city. Holding the capsule shows their local time, their time zone, the weather where they are, and a note when it is late there. Then you never text or call someone at three in the morning their time by accident. It is an ease-of-use feature, not a new kind of sharing: the person already chose to share their location, and the time zone follows from it.

## The problem

- You message people in other countries, states and regions. Their local time is not on screen anywhere in the conversation, even though their city now is.
- Working it out by hand means leaving Messages, opening Clock or a search engine, and remembering whether daylight saving applies. Most people skip this and guess.
- Guessing wrong has a cost: a late-night buzz, a missed call, a reply that waits ten hours because you sent it as they went to sleep.
- The information to fix this is already in the phone. The shared location gives the place. The time zone is a lookup from the place.

## What the mock-up shows

A single iPhone conversation screen in iOS 26 Messages, dark mode, in three states. The viewer is in Berkeley, California. The contact, Nathan, has shared their location and is in Cape Town, South Africa, ten hours ahead. The shared city is on screen in every state, because a shared location stays shared; nothing in the mock-up shows it arriving. Each state is one SVG and one PNG.

### State 1: today

What iOS 26 does now. The header is three floating glass elements over the scrolling conversation: a round back button on the left, a FaceTime pill on the right, and in the middle the avatar sitting on a capsule that reads:

- **Nathan** with the small chevron that opens contact details
- `Cape Town, South Africa` in secondary gray

This state is the baseline. Nothing in it is new.

### State 2: the difference, inline

The same capsule, one addition at the end of the second line:

- `Cape Town, South Africa · +10 hrs`

The whole line stays in the same gray and the same 14 pt text, so `+10 hrs` reads as part of the location, not as a badge. The capsule widens to fit. That is the whole inline feature.

### State 3: hold for their time

The viewer presses and holds the capsule. The capsule grows by four percent and lightens, a soft touch highlight shows under the finger, the conversation behind dims and blurs, and a card drops down under the capsule:

- Left: `11:47 PM` large, then `South Africa Standard Time` and `10 hours ahead of you`
- Right: a night icon and `63°` large, then `Clear` and `H:77° L:59°`, the weather where they are
- a hairline, then a small moon and `It's late there`

Release, and the card goes away. Nothing is sent, nothing changes.

## Copy and formatting rules

| Rule | Decision |
|---|---|
| Location granularity | As iOS shows it today: city and country (`Cape Town, South Africa`), or city and state inside the viewer's country (`Berkeley, CA`). Never a street or coordinates. |
| Inline difference | `+10 hrs`, `-3 hrs`, or nothing when the zones match. Half-hour zones are `+5.5 hrs`. One hour is `+1 hr`. Short, because it shares a line with the city. |
| Local time in the card | Follows the viewer's 12-hour or 24-hour setting. The mock-up uses 12-hour. |
| Zone name in the card | Full name, never only the abbreviation (CST is three zones): `South Africa Standard Time`. |
| Offset wording in the card | `10 hours ahead of you`, `3 hours behind you`, `Same time as you`. |
| Late note | Shown between 10:00 PM and 7:00 AM their time: `It's late there` until midnight, `It's early there` after. Assumption: a real feature would use their shared Sleep Focus hours when available. |
| Weather in the card | Current temperature in the viewer's units, the condition, and the day's high and low, for the shared city, as the Weather app shows a saved city. The mock-up uses `63°`, `Clear`, `H:77° L:59°`: a plausible December night in Cape Town, not live data. |
| Separator | A middle dot with spaces, as iOS uses in Music and Podcasts metadata lines. |

## Behaviour rules

- The difference and the card appear only when the person has shared their location with you. Nothing is requested, inferred from carrier, IP or phone number, or guessed from a time stamp.
- The time zone is derived from the shared location, not read from their device. No new permission or data.
- If they stop sharing, the city line disappears as it does today and the difference goes with it.
- Group chats are out of scope. The obvious extension is a `3 time zones` line that opens a list.
- The weather comes from the shared city, the same source the Weather app uses for a saved city. No extra location is read.
- Nothing is ever shown to the other person. Nathan does not see that you can see their time or weather.

## Visual spec

Matches iOS 26 Messages in dark mode closely enough that a viewer accepts the screenshot as a real screen, with the `+10 hrs` and the card as the only differences.

| Element | Value |
|---|---|
| Frame | iPhone logical size 393 × 852 pt, exported at 3×. Screen corner radius 47. Background pure black. |
| Status bar | `1:47`, signal, `5G`, battery, all white. The Dynamic Island is invisible on black and is not drawn. |
| Floating header | Back button: 43 pt circle at (37, 81). FaceTime: 45 × 36 pt pill at the right, same height. Avatar: 50 pt circle centred at (196.5, 92), drawn over the capsule. Capsule: top 112, height 52 with the city line (38 with the name alone), corner radius 22, fill `#2A2A2D` at 92 % with a 1 pt inner highlight at 8 % white, width fitted to its text plus 16 pt each side. |
| Capsule text | Name 17 pt semibold white with a 6 × 10 pt gray chevron. City line 14 pt `#8E8E93`. The difference in white at 82 %. |
| Scrolled content | Earlier messages scroll behind the header and fade; the mock-up suggests this with one sent bubble at 20 % opacity under the header. |
| Hold card | 316 × 160 pt at top 178, radius 22, fill `#1E1E21` at 97 %. Two columns: time on the left, temperature on the right, both 30 pt semibold; their detail lines 13 pt gray; a hairline; the late note 15 pt white with a yellow moon. The conversation behind drops to 35 % opacity and blurs. |
| Bubbles | Received `#262628`, sent `#1E8CFF`, white text 17 pt, 9 pt vertical padding, radius 20, tails on the last bubble of each run, `Delivered` in 11 pt gray under the last sent bubble. |
| Composer | 38 pt `+` button in `#1C1C1E`, 43 pt tall field with a `#3A3A3C` hairline, `iMessage` placeholder in `#6E6E73`, mic icon, white home indicator. |

## How it is built

The mock-up is three plain SVG files, one per state, in `mockups/imessage-time-zone/`. They were produced by a small throwaway script that reads every string's rendered width from headless Chrome first, so the capsule, the name row and the card are centred on real text widths rather than estimates. The SVGs themselves are the source now and can be edited by hand or in Figma.

- Plain shapes and text only: `rect`, `circle`, `path`, `text`, one linear gradient for the avatar. No CSS classes, filters or `foreignObject`, so Figma imports every element as an editable layer and every string as live text. Layer names come from the `id` attributes (`name-capsule`, `location-line`, `time-diff`, `hold-popover`, `bubble-3-recv`, `composer` and so on).
- Figma: drag an SVG onto the canvas, or File, Place image. It lands as a frame at 393 × 852. Fonts resolve to SF Pro where it is installed; otherwise Figma asks for a replacement.
- PNG exports are made with headless Chrome at a device scale of 3, so 1179 × 2556 px, matching an iPhone screenshot.
- `index.html` shows the three states side by side with one line each. No npm packages, no build step.

## The concept video

`presentation/video/imessage-time-zone.mp4` is a 12 second vertical clip, 2160 × 3840 at 30 frames a second (rendered at a device scale of 2 so the 13 and 14 pt text stays crisp), in the style of the animated feature concepts posted on X: a phone on a dark gradient, a caption on top, iOS-style spring motion, a slow push-in, and a clean fade for looping.

It is cut for attention: no messages arrive one by one and nothing is introduced in stages. The thread, the shared city and `+10 hrs` are all on screen in the first frame, and the finger is on the capsule before three seconds are up. The hold card is the clip.

The beats, in seconds:

Revised 2026-12-04 on the author's feedback: the clip is longer so the captions can be read, a title line names the concept for the whole clip, and the phone has the Dynamic Island. The new line is still on screen from the first frame.

Revised 2026-12-08 after a critical review: the first frame is a finished poster with no fade from black, since a paused post shows frame one. The camera opens close on the header so the new line is readable at feed size, stays close while the card is up, and pulls back to the whole phone at 7.2 seconds for the reply. The draft is already typed when the clip opens and is first seen when the camera pulls back. The faint blue shape behind the header is gone, since it read as a glitch.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens close on the header. The thread is already there, and the capsule already reads Nathan and `Cape Town, South Africa · +10 hrs`. | Nathan is ten hours ahead. It says so under the name. |
| 2.6 | A finger lands on the capsule. It presses and lightens. | Hold their location for their time and weather. |
| 2.95 | The card springs down: `11:47 PM`, the zone, `10 hours ahead of you`, `63°` Clear, `H:77° L:59°`, `It's late there`. The conversation dims and blurs. | |
| 7.3 | The finger lifts. The card goes away. The camera pulls back and shows the draft `You up? Quick question` waiting in the field. | |
| 8.5 | The draft is deleted letter by letter. The cursor blinks over the empty field. | It's 11:47 PM there. So you wait until morning. |
| 11.5 | Fade to black, ready to loop. | |

How it is made: `mockups/imessage-time-zone/animation.html` draws the whole scene in HTML and CSS. Every visual state is a pure function of a time value, `seek(t)`, so frames can be rendered in any order and the result is identical on every run. Opened in a browser with no query string it plays live; with `?t=6.5` it shows that instant. `scripts/render-imessage-video.js` starts headless Chrome, drives it over the DevTools protocol with Node's built-in WebSocket, captures one PNG per frame, and encodes them with ffmpeg (libx264, crf 18). A full render takes about two minutes on a laptop.

```sh
node scripts/render-imessage-video.js                      # full render to presentation/video/
node scripts/render-imessage-video.js --only 1.0,5.0,8.2   # stills for checking a beat
```

To change a beat, edit the constants at the top of the script block in `animation.html` and render again. ffmpeg is the one tool outside Node and Chrome; install it with Homebrew.

## Files

```
docs/new-ideas/imessage-time-zone-brief.md              this file
mockups/imessage-time-zone/index.html                   the three states side by side
mockups/imessage-time-zone/1-today.svg                  State 1, what iOS 26 shows now
mockups/imessage-time-zone/2-inline-difference.svg      State 2, "+10 hrs" next to the city
mockups/imessage-time-zone/3-hold-for-time.svg          State 3, hold the capsule for the card
mockups/imessage-time-zone/animation.html               the concept animation, seek(t) driven
scripts/render-imessage-video.js                        renders the animation to MP4
presentation/screenshots/imessage-time-zone/*.png       3x exports, one per state
presentation/video/imessage-time-zone.mp4               the concept video, 12 s, 2160 × 3840
```

## Done when

- [x] The three states open from disk in Chrome and render at 393 × 852.
- [ ] Each SVG imports into Figma as editable layers (to confirm by dragging one in).
- [ ] The only visible difference between State 1 and a real iOS 26 Messages screenshot is the fictional content.
- [x] The capsule and card use the exact copy in this brief.
- [ ] A person who has not read this brief can say what the feature does from the State 2 screenshot alone.
- [x] PNG exports exist for every state; `index.html` shows the SVGs.
- [x] No real person's name, number, address, photo or message appears anywhere.

## Out of scope

- Group conversations, SMS and RCS threads, and the Messages list screen.
- Scheduling or "send later" suggestions. The feature informs; it does not act.
- Any change for the person whose location is shared.
- Android, WhatsApp or other apps. The same idea applies, but this mock-up is Messages only.
- A working prototype, time zone database or map integration.

## Prior art, for the slide or README

- iOS 26 Messages shows the shared city under the name. The time is the missing half.
- Slack shows `Local time: 11:47 PM` on every profile and warns before a late-night notification.
- Google Calendar and Outlook show a second time zone, but only in scheduling views.
- Find My shows where a shared contact is, but not what time it is there.

## Assumptions and open questions

- **Inline shows the offset, the card shows the time.** The second line is shared with the city, so it gets the shortest useful fact. Worth one alternative where the line shows the local time instead (`Cape Town, South Africa · 11:47 PM`).
- **The late-night window is 10 PM to 7 AM.** Assumed. A real feature would use shared Sleep Focus hours when available.
- **Hold, not tap.** A tap on the capsule already opens contact details, so the card lives on press-and-hold, like a context menu. A real implementation might put the same facts at the top of the contact details sheet too.
- **Viewer location.** Berkeley, California (UTC−8 in December) and Cape Town (UTC+2), a 10-hour gap, checked against the system time zone database on 2026-12-01 (13:49 PST was 23:49 SAST). The viewer's clock reads 1:47 PM, so it is 11:47 PM in Cape Town. South Africa has no daylight saving, so from March to November, when Berkeley is on PDT, the gap is 9 hours and the copy would read `+9 hrs`.
- **The contact's name.** Nathan, at the author's request, as a credit. Everything else about the person, and every message, is fictional.
