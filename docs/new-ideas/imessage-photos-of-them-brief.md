# Messages concept: the photo picker offers photos of them

Date: 2026-12-08. Status: new idea, fifth in the Messages concept series and the tenth concept overall. Mock-up as an animation page in `mockups/imessage-photos-of-them/` and a concept video in the shared format.

## The idea

Open the photo picker inside a conversation and it knows who you are texting. A row of filters sits above the grid, and the second one is the person: `With Nathan`. Tap it and the grid holds only photos they are in. `Favorites` and `Albums` sit beside it and combine with it.

- Today: the picker opens on every recent photo, newest first, and you scroll.
- Concept: `All` · `With Nathan` · `Favorites` · `Albums`

## The problem it solves

A friend asks for "one from Saturday" and you scroll back past screenshots, receipts and the dog. Photos already groups faces on the device, and a face can already be linked to a contact. The picker is opened from that contact's thread, so it has everything it needs to put their photos first.

## The states

1. **The picker.** The filter row is there as soon as the picker opens. `All` is on, and the grid is the usual mix.
2. **With Nathan.** Photos without them drop out, photos with them close ranks, and older ones arrive. The line under the filters reads `27 photos with Nathan`.
3. **Favorites as well.** The two filters combine: `8 favorites with Nathan`, two rows.
4. **Sent.** A tap picks a photo, it lands in the message field as `1 photo`, and a tap on the send arrow sends it.

## Rules

- The person filter appears only in a one-to-one thread, and only when Photos has a named face linked to that contact. In a group thread it reads `With this group` and matches photos with any of them.
- Matching is the face grouping Photos already does on the device. Nothing is uploaded and the other person learns nothing until a photo is sent.
- Filters combine. `With Nathan` plus `Favorites` is photos that are both. `Albums` opens the album list, and the person filter stays on inside an album.
- `All` clears the others.
- The count is always shown, so an empty result reads `No photos with Nathan` and not a blank grid.
- The nearest real features are People and Pets and Favorites in Photos, and the photo picker in Messages. Check the current iOS before posting.

## The concept video

`presentation/video/imessage-photos-of-them.mp4`, 12.5 seconds, 2160 × 3840 at 30 frames a second, in the shared format: a title line for the whole clip, captions that stay up at least two seconds, a finished poster as the first frame.

This concept is taps, not a hold, so no card springs out. The camera opens on the whole phone, moves in on the lower half for the picker, and eases back over the last three seconds.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens on the whole phone. Nathan has asked `Send me one from Saturday?` and the picker is open with its filter row. | Nathan asks for a photo. The picker offers photos of them. |
| 2.6 | A tap on `With Nathan`. The grid becomes `27 photos with Nathan`. | Only the photos they're in. Add Favorites to narrow it down. |
| 4.9 | A tap on `Favorites`. The grid becomes `8 favorites with Nathan`. | |
| 7.3 | A tap on the first photo. It is ticked and lands in the field as `1 photo`. | |
| 8.3 | A tap on the send arrow. The photo springs into the thread. `Delivered`. | Found in three taps. No scrolling back through the year. |
| 12.0 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/imessage-photos-of-them/animation.html --scale 2 --out presentation/video/imessage-photos-of-them.mp4
```

Stills come from the same page with `?t=1.0&still=1`, `?t=3.9&still=1` and `?t=10.5&still=1` at a device scale of 3.

## Files

```
docs/new-ideas/imessage-photos-of-them-brief.md             this brief
mockups/imessage-photos-of-them/animation.html              the scene; also the source of the stills
presentation/screenshots/imessage-photos-of-them/*.png      stills at 1179 × 2556 (picker, with them, sent)
presentation/video/imessage-photos-of-them.mp4              the concept video
```

## Out of scope

- The `Albums` list and the group-thread wording in the video. Both are described above.
- Real face matching. The grid is drawn by hand.

## Assumptions

- Every photo is a flat illustration drawn in the page. No real photo and no real face is used.
- Nathan is the contact's first name at the author's request. The other people in the photos are unnamed drawings. The message is fictional.
- "Three taps" counts the filter, the photo and the send arrow. The `Favorites` tap is optional, so the caption does not count it.
