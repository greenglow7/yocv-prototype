# Home Screen concept: today's time on the long-press menu

Date: 2026-12-03. Status: new idea, fifth of five concepts outside Messages. Mock-up as an animation page in `mockups/home-screen-time/` and a concept video in the shared format.

## The idea

Hold an app icon and the menu that already opens starts with one new block: how long you have used the app today, how that compares with your average, and a button to pause it until tomorrow.

## The problem it solves

Screen Time has the number, but it lives in Settings, where nobody is looking when they reach for the app. The long press is the one gesture that happens on the icon itself. It is the right place for the number and for the brake.

## The states

1. **The Home Screen.** Nothing new shows until the hold. The concept adds no badge and no nagging.
2. **Hold the icon.** The usual menu opens with the new block on top.
3. **Paused.** The icon dims under an hourglass and its label carries a small hourglass too. Tap it and the system asks before opening.

The menu:

| Line | Text |
|---|---|
| Big | `2h 14m` `today`, with a seven-day bar chart, today in orange |
| Under it | `47 min over your average` (orange, only when over) |
| New item | `Pause until tomorrow` |
| Existing items | `Edit Home Screen`, `Share App`, `Remove App` |

## Rules

- The block shows only for apps with more than 15 minutes today, so the menu for Calculator stays as it is.
- Under the average the second line reads `12 min under your average` in gray.
- A pause ends at midnight. Opening a paused app offers `One more minute` and `Open anyway`, as an app limit does today.
- Nothing is shared and nothing is new in the data. It is the existing Screen Time figure in a new place.
- The nearest real features are the Screen Time widget and app limits. Check the current iOS before posting.

## The concept video

`presentation/video/home-screen-time.mp4`, 9 seconds, 2160 × 3840 at 30 frames a second.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The phone rises in on a Home Screen. | You open it without thinking. |
| 1.9 | A finger lands on the Loop icon. | Hold the icon. Today's time, right there. |
| 2.25 | The Home Screen blurs back and the menu springs out. The finger lifts at 3.0 and the menu stays. | |
| 5.15 | A tap on `Pause until tomorrow`. The menu closes at 5.5. | |
| 5.65 | The icon dims under an hourglass. | Paused until tomorrow. Two hours was enough. |
| 8.5 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/home-screen-time/animation.html --scale 2 --out presentation/video/home-screen-time.mp4
```

## Files

```
docs/new-ideas/home-screen-time-brief.md           this brief
mockups/home-screen-time/animation.html            the scene; also the source of the stills
presentation/screenshots/home-screen-time/*.png    stills at 1179 × 2556 (before, hold, after)
presentation/video/home-screen-time.mp4            the concept video
```

## Assumptions

- Loop is a made-up app. The other tiles are plain drawings of common app types, not copies of real icons.
- The numbers are fictional.
