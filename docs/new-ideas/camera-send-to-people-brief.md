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

`presentation/video/camera-send-to-people.mp4`, 12.5 seconds, 2160 × 3840 at 30 frames a second.

It is cut to be read: a title line names the concept for the whole clip, each caption stays up for at least two seconds, and the card stays open for more than four. The phone has the Dynamic Island.

Revised 2026-12-08 after a critical review: the first frame is a finished poster with no fade from black, since a paused post shows frame one. The clip opens on the whole phone. For the hold the camera moves in on the lower half of the screen, where the target and the card sit, and the top of the phone fades under the captions. It eases back to the whole phone over the last three seconds. The sun in the illustration is smaller and higher, since at its old size it read as a fourth head.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens on the whole phone. The camera is open, the photo has just been taken, and three avatars sit on the thumbnail. | Group photo, just taken. The camera sees who's in it. |
| 2.6 | A finger lands on the thumbnail. | Hold the thumbnail to send it to all of them. |
| 2.95 | The card springs up. The finger lifts at 3.7 and the card stays. | |
| 7.3 | A tap on `Send to 3`. The card closes at 7.65. | |
| 7.8 | `Delivered to 3` springs in above the thumbnail. | Sent to all three. Before anyone asks. |
| 12.0 | Fade to black, ready to loop. | |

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
