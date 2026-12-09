# Messages concept: the flight in the header

Date: 2026-12-02. Status: new idea, second in the Messages concept series after `imessage-time-zone-brief.md`. Mock-up as an animation page in `mockups/imessage-flight/` and a concept video.

## The idea

Messages already recognises a flight number in a text. Tap `UA 523` today and a card shows the route, the gate and the status. The concept moves that one step earlier: while the flight is in the air, the floating header under the contact's name shows it, in the viewer's own time.

- Today: `Nathan`
- Concept: `Nathan` / `In the air · lands 6:40 PM`

Hold the capsule and a card shows the landing time and terminal, the flight and route, the time remaining, whether it is on time, and a line with the plane's position between the two airports.

## The problem it solves

Someone texts "boarding, see you tonight" and the next six hours are a slow drip of "landed yet?", "what time do you get in?", "which terminal?". The phone already knows all of it from the one text. It should answer before you ask, in the place you are already looking.

## The three states

### State 1: today

The capsule holds only the name. The boarding text sits in the thread with `UA 523` underlined, as the data detector draws it.

### State 2: the flight line

A second line under the name, in the same 14 pt gray as a shared location:

- `✈ In the air · lands 6:40 PM`

The time is the viewer's local time, since that is what they plan around. Before departure the line reads `Boards 9:50 AM · UA 523`. After landing it reads `Landed 6:32 PM` for an hour, then goes away.

### State 3: hold for the flight

Press and hold the capsule. A card springs down from it:

| Left column | Right column |
|---|---|
| `6:40 PM` (30 pt) | `3h 20m` (30 pt) |
| `Lands SFO · Terminal 3` | `remaining` |
| `UA 523 · JFK to SFO` | `On time` (green) |

Below a hairline, a route line: `JFK` on the left, `SFO` on the right, a blue segment for the distance flown and a white plane at the current position. The conversation dims and blurs behind the card. Lift the finger and it goes away.

## Copy and formatting rules

| Item | Rule |
|---|---|
| Header line | `In the air · lands 6:40 PM`. Landing time in the viewer's zone. If the flight is delayed, `lands 7:05 PM` with no extra word; the card carries the status. |
| Remaining time | `3h 20m`. Under an hour, `42m`. |
| Status | `On time` in green, `Delayed 25 min` in orange, `Landed` in gray. |
| Route | IATA codes only. Terminal where the airport publishes it, else omit the word. |
| Which flight | The most recent flight number the contact sent, while it is in the air or within the hour either side. Nothing is inferred from a flight the viewer sent. |

## Behaviour rules

- The line appears only for a flight number the contact themselves sent, and only while the flight is live. It is never a tracker; it shows what they chose to tell you.
- Everything on the card is what the existing flight preview already shows, rearranged for a glance.
- Tap the capsule as today to open the contact. Hold for the card. Release to dismiss.
- No notifications are added. The line is passive.

## Visual spec

Identical to the time-zone concept: iOS 26 dark Messages, the glass capsule at 52 pt tall under a 50 pt avatar, the card at 316 by 164 pt, 22 pt radius, `#1E1E21` at 97 percent. Blue `#1E8CFF` for the flown segment, green `#30D158` for `On time`.

## The concept video

`presentation/video/imessage-flight.mp4` is a 12 second vertical clip, 2160 × 3840 at 30 frames a second, cut like the revised time-zone clip: nothing is introduced in stages, the hold happens before three seconds are up, and the payoff is a positive action rather than a deleted draft.

Revised 2026-12-04 on the author's feedback: the clip is longer so the captions can be read, a title line names the concept for the whole clip, and the phone has the Dynamic Island. The new line is still on screen from the first frame.

Revised 2026-12-08 after a critical review: the first frame is a finished poster with no fade from black, since a paused post shows frame one. The camera opens close on the header so the new line is readable at feed size, stays close while the card is up, and pulls back to the whole phone at 7.2 seconds for the reply. The faint blue shape behind the header is gone, since it read as a glitch.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens close on the header. The boarding text is in the thread and the capsule already reads `In the air · lands 6:40 PM`. | Nathan's on a flight. The landing time is right there. |
| 2.6 | A finger lands on the capsule. | Hold it to see where the plane is. |
| 2.95 | The card springs down and the route line draws itself to the plane's position. | |
| 7.3 | The finger lifts. | |
| 7.7 to 9.0 | The viewer types `Dinner's at 8. I'll grab you at T3`. | Landing at 6:40. Dinner at 8, then. |
| 9.4 | The message sends and springs into the thread. `Delivered`. | |
| 11.5 | Fade to black, ready to loop. | |

How it is made: `mockups/imessage-flight/animation.html`, the same deterministic `seek(t)` page as the first concept. `?t=5.0` shows an instant; `?still=1` drops the stage so the phone screen alone fills a 393 by 852 viewport, which is how the PNG stills are exported at a device scale of 3.

```sh
node scripts/render-imessage-video.js --page mockups/imessage-flight/animation.html --scale 2 --out presentation/video/imessage-flight.mp4
node scripts/render-imessage-video.js --page mockups/imessage-flight/animation.html --only 1.0,5.0,11.0 --frames /tmp/flight-check
```

## Files

```
docs/new-ideas/imessage-flight-brief.md                 this brief
mockups/imessage-flight/animation.html                  the scene; also the source of the stills
presentation/screenshots/imessage-flight/*.png          stills at 1179 × 2556 (the flight line, the card, the reply)
presentation/video/imessage-flight.mp4                  the concept video, 12 s, 2160 × 3840
scripts/render-imessage-video.js                        shared renderer, now takes --page
```

## Done when

- The header line and the card read correctly at a glance in the stills.
- The video gets to the card before 3 seconds and ends on the sent reply.
- The brief, the stills and the video agree on every string and time.

## Out of scope

- Live data. The flight, the times and the progress are fictional and chosen to be plausible.
- The pre-departure and landed states in the video. They are described above and would be the first two extra stills.
- A map. The route line is deliberately simpler than the existing flight preview.

## Assumptions

- The viewer is in Berkeley, California. All times on screen are Pacific.
- Nathan is the contact's first name at the author's request. Everything else about the person, the flight and the thread is fictional.
- `UA 523` is a made-up flight number used as a plausible string, not a reference to any real flight.
