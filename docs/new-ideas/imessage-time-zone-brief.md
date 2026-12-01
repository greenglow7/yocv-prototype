# Messages with a local-time line: design brief

Date: 2026-11-30. Status: new idea, mock-up done as three SVG screens in `mockups/imessage-time-zone/` (open `index.html` from disk or on GitHub Pages; not served by `server.js`). PNG exports at 3x: `presentation/screenshots/imessage-time-zone/`. Concept video: `presentation/video/imessage-time-zone.mp4`. The SVGs are built for import into Figma, where each becomes editable layers.

This is a standalone concept mock-up of an Apple Messages feature. It is not part of YoCV, YoCard or YoVouch, and it is not a Yoma or GenU proposal. It lives in this repository because the Talent Finder mock-ups set the pattern for quick static mock-ups here. Every person, place and message in the mock-up is fictional.

## The idea in one paragraph

When someone has shared their location with you, Messages already knows where they are. The conversation header should use that. Under the person's name, show the city they are in, their local time right now, and how far ahead of or behind you they are. Then you never text or call someone at three in the morning their time by accident. It is an ease-of-use feature, not a new kind of sharing: the person already chose to share their location, and the time zone follows from it.

## The problem

- You message people in other countries, states and regions. Their local time is not on screen anywhere in the conversation.
- Working it out by hand means leaving Messages, opening Clock or a search engine, and remembering whether daylight saving applies. Most people skip this and guess.
- Guessing wrong has a cost: a late-night buzz, a missed call, a reply that waits eight hours because you sent it as they went to sleep.
- The information to fix this is already in the phone. Find My and Messages location sharing give the place. The time zone is a lookup from the place.

## What the mock-up shows

A single iPhone conversation screen, rendered in the style of iOS Messages, in three states. Each state is one HTML page and one screenshot.

### State 1: different time zone, daytime for them

The core case. The viewer is in San Francisco. The contact, Amara, has shared her location and is in Nairobi.

Header, top to bottom:

1. Back chevron and unread count on the left, FaceTime icon on the right, as in iOS.
2. Round avatar, 50 pt.
3. Name: **Amara** with the small chevron Messages uses to open contact details.
4. New line, secondary gray: `Nairobi, Kenya`
5. New line, secondary gray: `6:42 PM · 11 hours ahead of you`

The two new lines are the whole feature. Everything else on the screen is standard Messages.

Conversation under the header, written so the feature is doing visible work:

- Amara (gray, received): `Can we talk through the handover doc today?`
- Viewer (blue, sent): `Sure. Does 2 pm work?`
- Amara: `2 pm your time is 1 am here 😅`
- Viewer: `Right, sorry. 7 am mine, 6 pm yours?`
- Amara: `Perfect, call me then.`

Composer at the bottom: `iMessage` placeholder, plus button, microphone icon.

### State 2: different time zone, late night for them

Same screen, later in the day. The time line turns into a gentle note, still gray, no red, no alert:

- `Nairobi, Kenya`
- `11:58 PM · 11 hours ahead · It's late for Amara`

The point of this state is to show the feature at the moment it saves you from a mistake, without nagging. The conversation is the same as State 1 with one more unsent draft in the composer: `Quick question about the`, cursor blinking, to suggest the viewer pausing before sending.

### State 3: location not shared

Same contact, but she has not shared her location. The header is exactly today's Messages header: avatar, name, chevron. No location line, no time line, no placeholder, no "share location to see this" prompt. This state exists to show that the feature adds nothing when it has nothing to add.

### Optional, if time allows: the detail sheet

Tapping the header in State 1 opens the contact sheet Messages already has. Add one card near the top, under the row of Call, FaceTime, Mail and Info buttons:

- Small map tile with Nairobi pinned, as Find My shows it.
- `Nairobi, Kenya · East Africa Time (UTC+3)`
- `6:42 PM, 11 hours ahead of you`
- A thin 24-hour bar with a shaded block for roughly 9 am to 9 pm in their zone and a marker at their current time, so you can see at a glance where in their day they are.

This is optional. The three header states make the case on their own.

## Copy and formatting rules

These rules make the two lines predictable. They are rules for the mock-up; a real implementation would inherit most of them from iOS settings.

| Rule | Decision |
|---|---|
| Location granularity | City and country only, as `Nairobi, Kenya`. Within the viewer's country: city and state or region, as `Austin, TX`. Never a street, neighbourhood or coordinates. Messages already shows city-level location in Find My, so this reveals nothing new. |
| Time format | Follows the viewer's 12-hour or 24-hour setting. The mock-up uses 12-hour with `AM`/`PM`. |
| Offset wording | `11 hours ahead of you`, `3 hours behind you`, `Same time as you`. Half-hour and quarter-hour zones are written as `5½ hours ahead of you` and `5¾ hours ahead of you`. One hour is `1 hour`, not `1 hours`. |
| Zone name | Not shown in the header, only in the optional detail sheet, written as the full name with the UTC offset: `East Africa Time (UTC+3)`. Abbreviations alone are avoided because they collide (CST is three different zones). |
| Late-night note | Shown when their local time is between 10:00 PM and 7:00 AM. Text: `It's late for Amara` from 10 PM to midnight, `It's early for Amara` from midnight to 7 AM. Assumption: the real feature would use their Sleep Focus schedule when it is shared, and this fixed window when it is not. |
| Same time zone | Keep the location line, drop the offset: `Oakland, CA` and `6:42 PM · Same time as you`. Assumption: still useful to confirm they are nearby. |
| Stale location | If the last shared location is older than one hour, the time line still shows, because the time zone rarely changes, but the location line adds `as of 2 h ago`. Not rendered in the mock-up. |
| Separator | A middle dot with spaces on both sides, as iOS uses in Music and Podcasts metadata lines. |
| Live update | The time updates every minute. In the mock-up a few lines of JavaScript may tick the clock so a live demo moves; the screenshots use the fixed times above. |

## Behaviour rules

- The lines appear only when the person has shared their location with you through Find My or Messages. Nothing is requested, inferred from carrier, IP or phone number, or guessed from a time stamp.
- The time zone is derived from the shared location, not read from their device. That is why no new permission or new data is needed.
- If they stop sharing, both lines disappear on the next refresh. No "last known" time zone is kept.
- Group chats are out of scope for the mock-up. The brief notes the obvious extension: a `3 time zones` line that opens a list.
- Nothing is ever shown to the other person. Amara does not see that you can see her time.

## Visual spec for the mock-up

Match iOS Messages closely enough that a viewer accepts the screenshot as a real screen, with the two new lines as the only difference.

| Element | Value |
|---|---|
| Frame | iPhone 15 or 16 logical size, 393 × 852 pt. Export at 3× for slides. Device bezel optional; a plain screen with rounded corners is enough. |
| Status bar | `9:41`, signal, Wi-Fi, battery, as Apple's own screenshots use. The time on the status bar is the viewer's time and does not need to match the message times. |
| Type | SF Pro on Apple devices. Fall back to `-apple-system, system-ui`. Name 16 pt medium. Location and time lines 13 pt regular, secondary label gray `#8E8E93`. Messages 17 pt. |
| Colours | Sent bubble iMessage blue `#007AFF`, white text. Received bubble `#E9E9EB`, black text. Background white. Header background translucent light gray with a hairline bottom border, as iOS. |
| Bubbles | 18 pt corner radius, small tail on the last bubble of each run, max width about 75% of the screen. |
| Avatar | 50 pt circle with the initial `A` on a gray gradient, since the person is fictional. |
| Dark mode | Not required. If done, use Apple's dark palette: background `#000000`, received bubble `#262628`, secondary gray `#8D8D93`. |
| Composer | Rounded field with `iMessage` placeholder, plus button on the left, microphone on the right. |

## How it is built

The mock-up is three plain SVG files, one per state, in `mockups/imessage-time-zone/`. They were produced by a small throwaway script; the SVGs themselves are the source now and can be edited by hand or in Figma.

- Plain shapes and text only: `rect`, `circle`, `path`, `text`, one linear gradient for the avatar. No CSS classes, filters or `foreignObject`, so Figma imports every element as an editable layer and every string as live text. Layer names come from the `id` attributes (`header`, `location-line`, `time-line`, `bubble-3-recv`, `composer` and so on).
- Figma: drag an SVG onto the canvas, or File, Place image. It lands as a frame at 393 × 852. Fonts resolve to SF Pro where it is installed; otherwise Figma asks for a replacement.
- PNG exports are made with headless Chrome at a device scale of 3, so 1179 × 2556 px, matching an iPhone screenshot.
- `index.html` shows the three states side by side with one line each. No npm packages, no build step.

## The concept video

`presentation/video/imessage-time-zone.mp4` is a 15.5 second vertical clip, 1080 × 1920 at 30 frames a second, in the style of the animated feature concepts posted on X: a phone on a dark gradient, a caption on top, iOS-style spring motion, a slow push-in, and a clean fade for looping.

The beats, in seconds:

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The phone rises in. The header is today's, with no extra lines. | Texting someone eleven hours away. |
| 1.3 to 3.6 | Three bubbles spring in: the question, "Does 2 pm work?", and "2 pm your time is 1 am here". | |
| 5.2 | The grey system line says Amara started sharing her location. The header grows by 38 pt. | Share location, and Messages knows the time there. |
| 6.0 to 6.3 | `Nairobi, Kenya` and `6:42 PM · 11 hours ahead of you` spring in under the name. | |
| 7.7 to 9.7 | The clock rolls from 6:42 PM to 11:58 PM. Nothing else moves. | |
| 10.0 | The time line is replaced by `11:58 PM · 11 hours ahead · It's late for Amara`. | And tells you when it's late. |
| 10.9 to 12.4 | The draft `Quick question about the` types itself, then stops. The cursor blinks. | So you wait until morning. |
| 15.0 | Fade to black, ready to loop. | |

How it is made: `mockups/imessage-time-zone/animation.html` draws the whole scene in HTML and CSS. Every visual state is a pure function of a time value, `seek(t)`, so frames can be rendered in any order and the result is identical on every run. Opened in a browser with no query string it plays live; with `?t=6.5` it shows that instant. `scripts/render-imessage-video.js` starts headless Chrome, drives it over the DevTools protocol with Node's built-in WebSocket, captures one PNG per frame, and encodes them with ffmpeg (libx264, crf 18). A full render takes about two minutes on a laptop.

```sh
node scripts/render-imessage-video.js                      # full render to presentation/video/
node scripts/render-imessage-video.js --only 1.5,6.3,10.2  # stills for checking a beat
```

To change a beat, edit the constants at the top of the script block in `animation.html` and render again. ffmpeg is the one tool outside Node and Chrome; install it with Homebrew.

## Files

```
docs/new-ideas/imessage-time-zone-brief.md              this file
mockups/imessage-time-zone/index.html                   the three states side by side
mockups/imessage-time-zone/1-daytime.svg                State 1
mockups/imessage-time-zone/2-late-night.svg             State 2
mockups/imessage-time-zone/3-no-location.svg            State 3
mockups/imessage-time-zone/animation.html               the concept animation, seek(t) driven
scripts/render-imessage-video.js                        renders the animation to MP4
presentation/screenshots/imessage-time-zone/*.png       3x exports, one per state
presentation/video/imessage-time-zone.mp4               the concept video, 15.5 s, 1080 × 1920
```

The optional detail sheet from the section above is not built.

## Done when

- [x] The three states open from disk in Chrome and render at 393 × 852.
- [ ] Each SVG imports into Figma as editable layers (to confirm by dragging one in).
- [ ] The only visible difference between State 3 and a real Messages screenshot is the fictional content.
- [x] The two added lines in States 1 and 2 use the exact copy in this brief.
- [ ] A person who has not read this brief can say what the feature does from the State 1 screenshot alone.
- [x] PNG exports exist for every state; `index.html` shows the SVGs.
- [x] No real person's name, number, address or photo appears anywhere.

## Out of scope

- Group conversations, SMS and RCS threads, and the Messages list screen.
- Scheduling or "send later" suggestions. The feature informs; it does not act.
- Any change for the person whose location is shared.
- Android, WhatsApp or other apps. The same idea applies, but this mock-up is Messages only.
- A working prototype, time zone database or map integration.

## Prior art, for the slide or README

- Slack shows `Local time: 6:42 PM` on every profile and warns before a late-night notification. Messages has no equivalent.
- Google Calendar and Outlook show a second time zone, but only in scheduling views.
- Find My shows where a shared contact is, but not what time it is there.

## Assumptions and open questions

- **City granularity is enough.** Assumed. A state or region may be more useful inside large countries; State 1 could be re-rendered with `Austin, TX` to check.
- **The late-night window is 10 PM to 7 AM.** Assumed. A real feature would use shared Sleep Focus hours when available.
- **Both lines belong in the header, not in a banner above the first message.** Assumed, because the header is where Messages already puts facts about the person. Worth one alternative sketch if anyone disagrees.
- **Viewer location.** The mock-up fixes the viewer in San Francisco (UTC−8 in November) and the contact in Nairobi (UTC+3), an 11-hour gap. All times in this brief are consistent with that: 6:42 PM in Nairobi is 7:42 AM in San Francisco, and 11:58 PM in Nairobi is 12:58 PM in San Francisco. If the viewer moves to another city, recompute every time in the copy.
