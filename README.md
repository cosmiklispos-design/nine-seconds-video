[![make.fun](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600) [![rank](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600/cosmiklispos-design/nine-seconds-video/rank.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600) [![reward](https://make.fun/badge/post-x-nine-seconds-before-the-20261129-0600/cosmiklispos-design/nine-seconds-video/reward.svg)](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600)

# Nine Seconds Before the Deadline

A 14-second countdown video for the make.fun bounty
[post-x-nine-seconds-before-the-20261129-0600](https://make.fun/bounty/post-x-nine-seconds-before-the-20261129-0600):
the last ten seconds before a contest closes — entries landing, the
leaderboard settling and locking, $100 on the line with the top 50 sharing
the prize, the last entry, and then the door closes.

- **Format:** 1920x1080, 30fps, H.264, no voice, text on screen.
- **Structure:** title (0–2.5s) → countdown 9→1 with a caption per second
  (2.5–11.5s) → frozen "0 / CLOSED" under the official make.fun 16:9
  referral end card (11.5–14s), with our referral code typed into the
  field.
- **Render:** `main.ts` (Node, standard library only) drives ffmpeg:
  drawtext/color sources for the countdown, then the official transparent
  end card from the make.fun press manifest over the last 2.5 seconds
  (blur sigma 28, saturation 0.35, easing in over 0.8s), with the referral
  code typed in JetBrains Mono Bold 62px ink #191419. Run it with
  `node main.ts` — it verifies the output with ffprobe.
- **Referral:** our code is `fhhchmnw` — https://make.fun/r/fhhchmnw
- **Post:** the video is posted as a native video from the public X
  account; the post URL goes into `POST.json` after posting. The play code
  for the post text is `makefun-mascot-mittens-duck` (it is not in the
  video itself).
