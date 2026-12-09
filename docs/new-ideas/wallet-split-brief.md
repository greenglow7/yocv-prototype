# Wallet concept: split a payment where it sits

Date: 2026-12-03. Status: new idea, fourth of five concepts outside Messages. Mock-up as an animation page in `mockups/wallet-split/` and a concept video in the shared format.

## The idea

Hold a payment in Wallet and split it. The card already knows the amount, and the calendar already knows who you were with.

- Today: `Fig & Thistle` / `Dinner · Yesterday` / `$85.60`
- Concept: the same, plus `With Nathan`

## The problem it solves

Splitting a bill today means leaving Wallet, opening Messages, finding the person and typing the amount again from memory. The payment row has everything except the button.

## The states

1. **The line.** The payment row carries a small avatar and `With Nathan`.
2. **Hold the payment.** The row lifts and a card springs out under it.
3. **Requested.** The line becomes `Requested $42.80 from Nathan` with a green tick. When it is paid it reads `Nathan paid $42.80`.

The card:

| Line | Text |
|---|---|
| Title | `Split $85.60` |
| Under it | `From your calendar · Dinner with Nathan`. The card says where the name came from, so nobody has to wonder how Wallet knows. |
| Shares | `You $42.80` and `Nathan $42.80`, each with an avatar |
| Button | `Request $42.80` (white) |

## Rules

- "With" comes from a calendar event at that time and place, on the device. With no event the line is absent and the card opens with a people picker.
- Equal shares by default. Tap a share to type a different amount; the other share follows.
- The request goes out as a normal payment request in the thread with that person. Nothing new is added to the payment system.
- An odd cent goes to the person who paid.
- The nearest real feature is a payment request in Messages. Check the current iOS before posting.

## The concept video

`presentation/video/wallet-split.mp4`, 12.5 seconds, 2160 × 3840 at 30 frames a second.

It is cut to be read: a title line names the concept for the whole clip, each caption stays up for at least two seconds, and the card stays open for more than four. The phone has the Dynamic Island.

Revised 2026-12-08 after a critical review: the first frame is a finished poster with no fade from black, since a paused post shows frame one. The camera opens on a close shot that keeps the status bar and the Dynamic Island in frame, moves closer while the card is up so its small print is readable at feed size, and eases back over the last three seconds.

| Time | What happens | Caption |
|---|---|---|
| 0.0 | The clip opens close on the card and the list. The transactions list is up and the dinner already reads `With Nathan`. | You paid for dinner. Wallet sees it was with Nathan. |
| 2.6 | A finger lands on the payment. | Hold the payment to split it right there. |
| 2.95 | The card springs out. The finger lifts at 3.7 and the card stays. | |
| 7.3 | A tap on `Request $42.80`. The card closes at 7.65. | |
| 7.8 | The line changes to `Requested $42.80 from Nathan`. | $42.80 requested. No math, no awkward text. |
| 12.0 | Fade to black, ready to loop. | |

```sh
node scripts/render-imessage-video.js --page mockups/wallet-split/animation.html --scale 2 --out presentation/video/wallet-split.mp4
```

## Files

```
docs/new-ideas/wallet-split-brief.md           this brief
mockups/wallet-split/animation.html            the scene; also the source of the stills
presentation/screenshots/wallet-split/*.png    stills at 1179 × 2556 (before, hold, after)
presentation/video/wallet-split.mp4            the concept video
```

## Assumptions

- The payment card is a made-up design with a made-up name and last four digits. It shows no bank or network mark.
- The shops and the amounts are fictional. Nathan is the contact's first name at the author's request.
