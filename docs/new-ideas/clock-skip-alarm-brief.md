# Clock concept: skip tomorrow's alarm

Date: 2026-12-03. Status: new idea, first of five concepts outside Messages. Mock-up as an animation page in `mockups/clock-skip-alarm/` and a concept video in the same format as the Messages series.

## The idea

A repeating alarm knows when tomorrow is a day off in your calendar. It says so under its label, and a press and hold offers to skip that one morning.

- Today: `7:00 AM` / `Work, every weekday`
- Concept: `7:00 AM` / `Work, every weekday` / `Labor Day tomorrow`

## The problem it solves

Everyone has been woken at 7 on a holiday. The other failure is worse: you turn the alarm off the night before and forget to turn it back on. A one-day skip fixes both, because the alarm stays on.

## The states

1. **The line.** The alarm row carries an orange line with a calendar glyph: `Labor Day tomorrow`. It shows only when the next ring falls on an all-day holiday or a day marked off in the calendar.
2. **Hold the alarm.** The row lifts, the list falls back, and a card springs out under it.
3. **Skipped.** The line becomes `Skipped Mon · next Tue 7:00 AM`. The switch stays green.

The card:

| Line | Text |
|---|---|
| Title | `Tomorrow is Labor Day` |
| Source | `From your calendar · Mon, Sep 7` |
| Big | `Tue 7:00 AM` |
| Under it | `next ring if you skip tomorrow` |
| Buttons | `Skip tomorrow` (orange) and `Keep it` |

## Rules

- The line appears the evening before, never earlier. It is passive and sends no notification.
- A skip applies to one ring. The repeat rule is untouched.
- A skipped alarm can be brought back with the same hold: the button reads `Ring tomorrow after all`.
- The nearest real feature is the Sleep schedule, which can change the next wake-up only. Regular alarms cannot do this as far as the author knows; check the current iOS before posting.

## The concept video

`presentation/video/clock-skip-alarm.mp4`, 12.5 seconds, 2160 × 3840 at 30 frames a second.

It is cut to be read: a title line names the concept for the whole clip, each caption stays up for at least two seconds, and the card stays open for more than four. The phone has the Dynamic Island.

Revised 2026-12-08 after a critical review: the first frame is a finished poster with no fade from black, since a paused post shows frame one. The camera opens on a close shot that keeps the status bar and the Dynamic Island in frame, moves closer while the card is up so its small print is readable at feed size, and eases back over the last three seconds.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens on the alarm list, close. The alarm list is up and the 7:00 alarm already carries `Labor Day tomorrow`. | Your 7:00 alarm knows tomorrow is a holiday. |
| 2.6 | A finger lands on the alarm. | Hold the alarm to skip just tomorrow. |
| 2.95 | The card springs out. The finger lifts at 3.7 and the card stays. | |
| 7.3 | A tap on `Skip tomorrow`. The card closes at 7.65. | |
| 7.8 | The line changes to `Skipped Mon · next Tue 7:00 AM`. | Skipped once. Back on Tuesday by itself. |
| 12.0 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/clock-skip-alarm/animation.html --scale 2 --out presentation/video/clock-skip-alarm.mp4
```

## Files

```
docs/new-ideas/clock-skip-alarm-brief.md            this brief
mockups/clock-skip-alarm/animation.html             the scene; also the source of the stills
mockups/concept-shared/stage.css, stage.js          the stage, the captions and the hold-then-tap beats, shared by all five
presentation/screenshots/clock-skip-alarm/*.png     stills at 1179 × 2556 (before, hold, after)
presentation/video/clock-skip-alarm.mp4             the concept video
```

## Assumptions

- It is Sunday 6 September 2026, 10:30 PM. Labor Day is Monday 7 September 2026.
- The alarms and the calendar are fictional.
