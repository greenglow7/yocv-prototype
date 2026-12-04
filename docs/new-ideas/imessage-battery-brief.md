# Messages concept: their battery under the name

Date: 2026-12-02. Status: new idea, fourth in the Messages concept series. Mock-up as an animation page in `mockups/imessage-battery/` and a concept video.

## The idea

Find My already shows the battery of your own devices and of family devices. The concept lets a contact choose to share their battery level with you the way they share a location, and Messages shows it under their name when it matters: when the phone is nearly dead.

- Today: `Nathan`
- Concept, under 10 percent: `Nathan` / `🔋 Phone at 3%`

Hold the capsule for the detail: the level, whether it is charging, Low Power Mode, when the reading was taken, and a reminder that it is shared through Find My.

## The problem it solves

Twenty minutes of silence reads as being ignored. Often it is a dead phone. One line turns "Hello???" into "no stress, see you there".

## The states

### State 1: the unanswered text

A sent bubble, `Delivered`, no reply. The capsule already carries the battery line because the level is under 10 percent.

### State 2: hold for the battery

Press and hold the capsule. A card springs down:

| Left column | Right column |
|---|---|
| `3%` (30 pt, red) | `4:52 PM` (30 pt) |
| `Not charging` | `last update` |
| `Low Power Mode on` | `9 min ago` |

Below a hairline: a battery glyph and `Battery shared through Find My`.

### State 3: the reply

The impatient draft is deleted and a kinder one is sent.

## Copy and formatting rules

| Item | Rule |
|---|---|
| When the line shows | Only under 10 percent, or when the phone is off. Above that the capsule is the plain name. Nobody needs to know a friend is at 64 percent. |
| Line text | `Phone at 3%`, red battery glyph, gray text. Off: `Phone is off · 4:52 PM`. |
| Charging | `Charging · 3%` with a green glyph, and the line stays until 20 percent. |
| Last update | The time of the last reading, with `9 min ago` under it when it is older than five minutes. |

## Behaviour rules

- Sharing is opt-in by the contact, per person, in the same place as location sharing, and shows in the contact's own Find My as something they are sharing.
- The line is passive. No notification when a friend's phone dies.
- The viewer sees the level only while the contact shares it. Stopping removes the line at once.

## Visual spec

Same system as the other concepts. Capsule 52 pt tall with the battery glyph at 16 by 13 pt. The capsule is never narrower than 150 pt, so a short line does not pinch the name. Card 316 by 164 pt. Red `#FF453A` for the level and the glyph fill.

## The concept video

`presentation/video/imessage-battery.mp4` is a 9.5 second vertical clip, 2160 × 3840 at 30 frames a second, in the shared format.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The phone rises in. `Still on for 6?`, `Delivered`, and the capsule already reads `Phone at 3%`. | No reply for twenty minutes. |
| 0.5 to 1.1 | The viewer types `Hello???`. | |
| 1.9 | A finger lands on the capsule. | Hold the name. Their battery, shared with you. |
| 2.25 | The card springs down. | |
| 5.6 | The finger lifts. | |
| 5.9 | `Hello???` is deleted. | 3%. Not ghosting you. So you don't double-text. |
| 6.5 to 7.5 | The viewer types `No stress, see you there`. | |
| 7.8 | It sends. `Delivered` moves under it. | |
| 9.0 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/imessage-battery/animation.html --scale 2 --out presentation/video/imessage-battery.mp4
```

Stills come from the same page with `?t=3.5&still=1` at a device scale of 3.

## Files

```
docs/new-ideas/imessage-battery-brief.md                this brief
mockups/imessage-battery/animation.html                 the scene; also the source of the stills
presentation/screenshots/imessage-battery/*.png         stills at 1179 × 2556 (line, card, reply)
presentation/video/imessage-battery.mp4                 the concept video, 9.5 s, 2160 × 3840
```

## Out of scope

- The charging and phone-off states in the video.
- Any real Find My behaviour. Apple does not share battery between friends today; this is the concept.

## Assumptions

- The viewer is in Berkeley, California, at 5:01 PM.
- Nathan is the contact's first name at the author's request. The messages are fictional.
