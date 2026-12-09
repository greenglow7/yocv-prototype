# Messages concept: hold a place name

Date: 2026-12-02. Status: new idea, third in the Messages concept series. Mock-up as an animation page in `mockups/imessage-place/` and a concept video.

## The idea

Someone texts "meet at Elmwood Roasters in 20?". Today you leave Messages, search Maps, check the hours, come back. The concept: Messages recognises the place name the way it already recognises an address, underlines it, and a press and hold shows the Maps card right there, under the bubble.

## The problem it solves

The decision "yes, see you there" depends on three facts: is it open, when does it close, how far is it. All three live in Maps. The thread is where the decision gets made, so that is where the facts should appear.

## The states

### State 1: the suggestion

A received bubble with the place name underlined by the data detector, as addresses are today. The header is a plain name capsule; nothing about this concept lives in the header.

### State 2: hold the name

Press and hold the place name. The bubble lifts a little, the rest of the screen dims, and a card springs out under the bubble:

| | |
|---|---|
| `Elmwood Roasters` (17 pt semibold) | |
| `Coffee · 0.6 mi · College Ave` | |
| `Open` (30 pt, green) | `12 min` (30 pt) |
| `Closes 6:00 PM` | `walk · 4 min drive` |
| `Directions` | `Share ETA` |

Lift the finger and the card goes away.

### State 3: the reply

The viewer sees it closes in 35 minutes and replies "Closes at 6! Mine instead?" without leaving the thread.

## Copy and formatting rules

| Item | Rule |
|---|---|
| Status | `Open` green, `Closes soon` orange inside the last 30 minutes, `Closed` red with `Opens 7 AM` under it. |
| Distance | Miles to one decimal under 10, whole miles above. Walking time first when under 20 minutes, else driving time first. |
| Buttons | The two Maps actions that matter from a text: `Directions` and `Share ETA`. |
| Which place | The Maps result nearest to the viewer with that name. If there are several within a mile, the card says `3 nearby` and the Directions button opens the list. |

## Behaviour rules

- Detection is on-device, like address and date detection today. Nothing is sent anywhere until the viewer holds.
- Tap the underlined name as today to open Maps. Hold for the card. Release to dismiss.
- The card reads from Maps; nothing is stored in the thread.

## Visual spec

Same system as the other two concepts. The plain name capsule is 44 pt tall and as wide as the name and its chevron plus 24 pt either side. Card 316 by 196 pt, anchored 13 pt under the bubble and aligned to its left edge, 22 pt radius, `#1E1E21` at 97 percent. Green `#30D158` for `Open`. Buttons 136 by 40 pt, white at 8 percent, blue `#1E8CFF` text.

## The concept video

`presentation/video/imessage-place.mp4` is a 12 second vertical clip, 2160 × 3840 at 30 frames a second, in the shared format: nothing introduced in stages, the hold before three seconds, a positive payoff.

Revised 2026-12-04 on the author's feedback: the clip is longer so the captions can be read, a title line names the concept for the whole clip, and the phone has the Dynamic Island. The new line is still on screen from the first frame.

Revised 2026-12-08 after a critical review: the first frame is a finished poster with no fade from black, since a paused post shows frame one. The camera opens close on the header so the new line is readable at feed size, stays close while the card is up, and pulls back to the whole phone at 7.2 seconds for the reply. The faint blue shape behind the header is gone, since it read as a glitch.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens close on the header and the bubble. The suggestion is in the thread with the place name underlined. | Nathan suggests a place. Is it even open? |
| 2.6 | A finger lands on the place name. The bubble lifts. | Hold the place name for hours and distance. |
| 2.95 | The card springs out under the bubble. The header dims. | |
| 7.3 | The finger lifts. | |
| 7.7 to 8.9 | The viewer types `Closes at 6! Mine instead?`. | It closes in 35 minutes. Good to know before you leave. |
| 9.3 | The message sends. `Delivered`. | |
| 11.5 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/imessage-place/animation.html --scale 2 --out presentation/video/imessage-place.mp4
```

Stills come from the same page with `?t=5.0&still=1` at a device scale of 3.

## Files

```
docs/new-ideas/imessage-place-brief.md                  this brief
mockups/imessage-place/animation.html                   the scene; also the source of the stills
presentation/screenshots/imessage-place/*.png           stills at 1179 × 2556 (suggestion, card, reply)
presentation/video/imessage-place.mp4                   the concept video, 12 s, 2160 × 3840
```

## Out of scope

- Live Maps data. The place, hours and distances are fictional and plausible.
- The `Closed` and `3 nearby` states in the video.

## Assumptions

- The viewer is in Berkeley, California, at 5:25 PM.
- Nathan is the contact's first name at the author's request. The place and the messages are fictional.
