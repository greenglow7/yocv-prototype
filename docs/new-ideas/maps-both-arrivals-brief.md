# Maps concept: both arrival times

Date: 2026-12-03. Status: new idea, third of five concepts outside Messages. Mock-up as an animation page in `mockups/maps-both-arrivals/` and a concept video in the shared format.

## The idea

You are navigating to meet a friend who shares their location with you. The arrival bar shows their arrival time under yours. Hold the bar for the two side by side and a one-tap message.

- Today: `6:12 arrival · 9 min · 2.1 mi`
- Concept: the same, plus `Nathan arrives 6:04 · 8 min before you`

## The problem it solves

Share ETA sends your time out. It never shows theirs. So the question "who gets there first?" still means leaving Maps, opening Find My, and doing the sum yourself. It follows on from the place-name concept in Messages, which uses the same coffee shop.

## The states

1. **The line.** The arrival bar has a second row with the friend's avatar and their arrival time. Their pin moves on the map.
2. **Hold the bar.** The map falls back and a card springs up above the bar.
3. **Sent.** The row becomes `Sent to Nathan · Delivered` with a green tick, then returns to the arrival line.

The card:

| Line | Text |
|---|---|
| Title | `Meeting at Elmwood Roasters` |
| You | a blue bar, nine minutes long, `6:12 PM` |
| Nathan | a violet bar, one minute long, `6:04 PM` |
| Note | `Nathan arrives 8 min before you` |
| Button | `Send "Running 8 min behind"` |

## Rules

- The line shows only when the friend already shares their location with you and is heading to the same place. It reveals nothing they have not already shared.
- The message is written from the difference. If you are first, the button reads `Send "I'm 8 min ahead, grabbing a table"`.
- Under two minutes apart, the note reads `You arrive together` and there is no button.
- The nearest real feature is Share ETA. Check the current iOS before posting.

## The concept video

`presentation/video/maps-both-arrivals.mp4`, 12.5 seconds, 2160 × 3840 at 30 frames a second.

It is cut to be read: a title line names the concept for the whole clip, each caption stays up for at least two seconds, and the card stays open for more than four. The phone has the Dynamic Island.

Revised 2026-12-08 after a critical review: the first frame is a finished poster with no fade from black, since a paused post shows frame one. The clip opens on the whole phone. For the hold the camera moves in on the lower half of the screen, where the target and the card sit, and the top of the phone fades under the captions. It eases back to the whole phone over the last three seconds.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens on the whole phone. Navigation is running and the bar already reads `Nathan arrives 6:04`. His pin closes in on the destination. | Meeting Nathan. Their arrival sits under yours. |
| 2.6 | A finger lands on the arrival bar. | Hold your arrival time to compare the two. |
| 2.95 | The card springs up and the two bars draw. The finger lifts at 3.7 and the card stays. | |
| 7.3 | A tap on the message button. The card closes at 7.65. | |
| 7.8 | The row changes to `Sent to Nathan · Delivered`. | One tap says you're 8 minutes behind. |
| 12.0 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/maps-both-arrivals/animation.html --scale 2 --out presentation/video/maps-both-arrivals.mp4
```

## Files

```
docs/new-ideas/maps-both-arrivals-brief.md           this brief
mockups/maps-both-arrivals/animation.html            the scene; also the source of the stills
presentation/screenshots/maps-both-arrivals/*.png    stills at 1179 × 2556 (before, hold, after)
presentation/video/maps-both-arrivals.mp4            the concept video
```

## Assumptions

- It is 6:03 PM. You arrive at 6:12, Nathan at 6:04.
- The map is drawn for this mock-up and matches no real streets. The street names are common ones used as plausible labels.
- Nathan is the contact's first name at the author's request. The place is fictional.
