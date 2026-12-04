# Camera concept: send to everyone in it

Date: 2026-12-03. Status: new idea, second of five concepts outside Messages. Mock-up as an animation page in `mockups/camera-send-to-people/` and a concept video in the shared format.

## The idea

You take a group photo. The Camera thumbnail shows who is in it as three small avatars on its corner. Hold the thumbnail and one button sends the photo to all of them.

## The problem it solves

"Send me the pics" is said after every group photo. Photos already recognises the faces and already knows the contacts. The send should take one tap, at the moment the photo is taken, not a search through the share sheet later.

## The states

1. **The avatars.** Right after the shot, up to three avatars sit on the thumbnail's top right corner. They show only for people in your contacts that Photos has already named.
2. **Hold the thumbnail.** A card springs up from it.
3. **Sent.** A small pill above the thumbnail reads `Delivered to 3` with a green tick, then fades after a few seconds.

The card:

| Line | Text |
|---|---|
| Title | `Send to everyone in it`, next to a small copy of the photo |
| Under it | `3 people recognised` |
| People | `Nathan`, `Maya`, `Jo`, each with an avatar |
| Button | `Send to 3` (blue) |

## Rules

- Recognition is on the device, as it is in Photos today. Nothing leaves the phone until the button is tapped.
- Only named contacts appear. A stranger in the frame is never suggested.
- Tap a person in the card to leave them out; the button counts down to `Send to 2`.
- Each person gets the photo in their own thread, not in a new group chat.
- The nearest real feature is the people suggestion in the share sheet. Check the current iOS before posting.

## The concept video

`presentation/video/camera-send-to-people.mp4`, 9 seconds, 2160 × 3840 at 30 frames a second.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The phone rises in. The camera is open, the photo has just been taken, and three avatars sit on the thumbnail. | Group photo, taken. |
| 1.9 | A finger lands on the thumbnail. | Hold the thumbnail. It knows who's in it. |
| 2.25 | The card springs up. The finger lifts at 3.0 and the card stays. | |
| 5.15 | A tap on `Send to 3`. The card closes at 5.5. | |
| 5.65 | `Delivered to 3` springs in above the thumbnail. | Sent to all three. Before anyone asks. |
| 8.5 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/camera-send-to-people/animation.html --scale 2 --out presentation/video/camera-send-to-people.mp4
```

## Files

```
docs/new-ideas/camera-send-to-people-brief.md           this brief
mockups/camera-send-to-people/animation.html            the scene; also the source of the stills
presentation/screenshots/camera-send-to-people/*.png    stills at 1179 × 2556 (before, hold, after)
presentation/video/camera-send-to-people.mp4            the concept video
```

## Assumptions

- The photo is a flat drawing made for this mock-up. No real photo or face is used.
- Nathan is the first contact's name at the author's request. Maya and Jo are made-up first names.
