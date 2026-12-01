// main.ts — renders video.mp4 for "Nine seconds before the deadline"
// (make.fun competition post-x-nine-seconds-before-the-20261129-0600)
// Node 22+, standard library only. Run: node main.ts
// Renders with ffmpeg: a countdown clip, then the official 16:9 referral
// end card (from the make.fun press manifest, used as-is) over the last
// 2.5 seconds, with our referral code typed into its field.
//
// CREATIVE DECISION (decided in this session):
// "Nine seconds before the deadline" — a 14-second, 1920x1080, 30fps
// countdown video, no voice. Dark ink background (#191419) with make.fun
// magenta (#c41c83) accents and a progress bar filling along the bottom:
//   0.0-2.5s  Title: "NINE SECONDS / BEFORE THE DEADLINE" +
//             "a make.fun contest is about to close"
//   2.5-11.5s Countdown 9 -> 1, one huge digit per second, each with a
//             caption of what happens in the last seconds:
//               9 "entries are landing"
//               8 "the leaderboard is moving"
//               7 "$100 on the line"
//               6 "top 50 share the prize"
//               5 "one more entry slips in"
//               4 "the board is settling"
//               3 "ranks are locking"
//               2 "the last entry lands"
//               1 "and then -"
//  11.5-14.0s Frozen "0 / CLOSED" frame under the official 16:9 referral
//             end card: clip blurs (sigma 28) and desaturates (0.35),
//             easing in over 0.8s; magenta wash, mark, wordmark and
//             "Use my referral code" build; referral code "fhhchmnw"
//             typed in JetBrains Mono Bold 62px ink #191419 at x=432,
//             centred on y=733, caret covered white (per manifest).

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const crypto = require("node:crypto");
const https = require("node:https");
const path = require("node:path");

const W = 1920;
const H = 1080;
const FPS = 30;
const DUR = 14; // seconds
const CARD_START = 11.5; // card overlays the last 2.5 s
const CARD_LEN = 2.5;
const CARD_REST = 1.433; // field comes to rest this far into the card
const CODE = "fhhchmnw"; // our make.fun referral code
const CARD_URL =
  "https://make.fun/press/referral-card/16x9/makefun-card-16x9-transparent.webm";
const CARD_SHA256 =
  "84bca17df5ea3d8d96a28e354587bb72079b813e41a5268bb325b6c9ee307e29";
const FONT_URL =
  "https://github.com/JetBrains/JetBrainsMono/raw/master/fonts/ttf/JetBrainsMono-Bold.ttf";
const CARD_FILE = "makefun-card-16x9-transparent.webm";
const FONT_FILE = "JetBrainsMono-Bold.ttf";
const SANS_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
const INK = "0x191419";
const MAGENTA = "0xc41c83";
const WHITE = "0xFFFFFF";

function run(cmd, args, opts = {}) {
  console.log(`$ ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { stdio: "inherit", ...opts });
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    console.log(`downloading ${url} -> ${dest}`);
    const file = fs.createWriteStream(dest);
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          fs.unlinkSync(dest);
          download(res.headers.location, dest).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`GET ${url} -> HTTP ${res.statusCode}`));
          return;
        }
        res.pipe(file);
        file.on("finish", () => file.close(resolve));
      })
      .on("error", reject);
  });
}

function sha256(file) {
  return crypto
    .createHash("sha256")
    .update(fs.readFileSync(file))
    .digest("hex");
}

async function ensureAssets() {
  if (!fs.existsSync(CARD_FILE)) {
    await download(CARD_URL, CARD_FILE);
  }
  const sum = sha256(CARD_FILE);
  console.log(`card sha256: ${sum}`);
  if (sum !== CARD_SHA256) {
    throw new Error(`card sha256 mismatch: got ${sum}`);
  }
  if (fs.statSync(CARD_FILE).size !== 767475) {
    throw new Error("card size mismatch");
  }
  console.log("card OK: 1920x1080 transparent webm, 2.5s, as listed in manifest");
  if (!fs.existsSync(FONT_FILE)) {
    await download(FONT_URL, FONT_FILE);
  }
  const head = fs.readFileSync(FONT_FILE).subarray(0, 4);
  if (head.toString("latin1") !== "\x00\x01\x00\x00") {
    throw new Error("JetBrains Mono Bold did not download as a TTF");
  }
  console.log("font OK: JetBrains Mono Bold");
}

// One drawtext filter for a centred line shown between t0 and t1.
function textLine(text, size, y, t0, t1, color = WHITE) {
  return (
    `drawtext=fontfile=${SANS_BOLD}:text='${text}':fontsize=${size}` +
    `:fontcolor=${color}:x=(w-text_w)/2:y=${y}` +
    `:enable='between(t\\,${t0}\\,${t1})'`
  );
}

function renderBase() {
  // Drawtexts for the title / countdown / CLOSED scenes.
  const filters = [];
  // Small make.fun tag, top-left, whole clip.
  filters.push(
    `drawtext=fontfile=${SANS_BOLD}:text='make.fun':fontsize=44:fontcolor=${MAGENTA}:x=60:y=48`
  );
  // Title scene, 0 - 2.5 s.
  filters.push(textLine("NINE SECONDS", 150, 360, 0, 2.5));
  filters.push(textLine("BEFORE THE DEADLINE", 92, 560, 0, 2.5));
  filters.push(
    textLine("a make.fun contest is about to close", 48, 720, 0, 2.5)
  );
  // Countdown 9 -> 1, one digit per second from 2.5 s to 11.5 s.
  const captions = [
    ["9", "entries are landing"],
    ["8", "the leaderboard is moving"],
    ["7", "$100 on the line"],
    ["6", "top 50 share the prize"],
    ["5", "one more entry slips in"],
    ["4", "the board is settling"],
    ["3", "ranks are locking"],
    ["2", "the last entry lands"],
    ["1", "and then -"],
  ];
  captions.forEach(([digit, caption], i) => {
    const t0 = 2.5 + i;
    const t1 = 3.5 + i;
    filters.push(
      `drawtext=fontfile=${SANS_BOLD}:text='${digit}':fontsize=520` +
        `:fontcolor=${WHITE}:x=(w-text_w)/2:y=(h-text_h)/2-140` +
        `:enable='between(t\\,${t0}\\,${t1})'`
    );
    filters.push(textLine(caption, 56, 880, t0, t1));
  });
  // Frozen "0 / CLOSED" frame under the end card, from 11.5 s on.
  filters.push(
    `drawtext=fontfile=${SANS_BOLD}:text='0':fontsize=520` +
      `:fontcolor=${WHITE}:x=(w-text_w)/2:y=(h-text_h)/2-140` +
      `:enable='gte(t\\,11.5)'`
  );
  filters.push(textLine("CLOSED", 84, 880, 11.5, 14));

  // Progress bar: a magenta strip sliding in from the left, its visible
  // width growing 0 -> 1920px over 0 -> 11.5s. Implemented as the overlay
  // filter's x-expression (overlay re-evaluates x per frame with t in
  // seconds, verified). scale's per-frame width eval and drawbox's w
  // expression do NOT re-evaluate reliably in multi-input graphs on this
  // ffmpeg build, so they are not used for the bar.
  const fc =
    `[0:v]${filters.join(",")}[bg];` +
    `[bg][1:v]overlay=x='-1920+1920*min(t/11.5\\,1)':y=1052:eof_action=repeat[base]`;
  run("ffmpeg", [
    "-y",
    "-f", "lavfi",
    "-i", `color=c=${INK}:s=${W}x${H}:r=${FPS}:d=${DUR}`,
    "-f", "lavfi",
    "-i", `color=c=${MAGENTA}:s=${W}x28:r=${FPS}:d=11.5`,
    "-filter_complex", fc,
    "-map", "[base]",
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-r", String(FPS),
    "-an",
    "base.mp4",
  ]);
  console.log("base clip rendered: base.mp4");
}

function renderFinal() {
  const t = CARD_START;
  const rest = (CARD_START + CARD_REST).toFixed(3);
  const fc =
    `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,` +
    `crop=${W}:${H},setsar=1,fps=${FPS},format=yuva420p,split[clip][soft];` +
    `[soft]gblur=sigma=28,eq=saturation=0.35,` +
    `fade=t=in:st=${t}:d=0.8:alpha=1[soft];` +
    `[clip][soft]overlay[bg];` +
    `[1:v]format=yuva420p,setpts=PTS-STARTPTS+${t}/TB[card];` +
    `[bg][card]overlay=eof_action=pass,` +
    // Cover the blinking caret with white once the field rests.
    `drawbox=x=430:y=692:w=9:h=81:color=white:t=fill:enable='gte(t\\,${rest})',` +
    // Type the referral code into the field (manifest 16:9 numbers).
    `drawtext=fontfile=${FONT_FILE}:text=${CODE}:fontsize=62:fontcolor=0x191419` +
    `:x=432:y=733-(ascent-descent)/2:enable='gte(t\\,${rest})'[v]`;
  run("ffmpeg", [
    "-y",
    "-i", "base.mp4",
    "-c:v", "libvpx-vp9",
    "-i", CARD_FILE,
    "-filter_complex", fc,
    "-map", "[v]",
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-crf", "18",
    "-movflags", "+faststart",
    "-r", String(FPS),
    "-an",
    "video.mp4",
  ]);
  console.log("final video rendered: video.mp4");
}

function verify() {
  const out = execFileSync(
    "ffprobe",
    [
      "-v", "error",
      "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate",
      "-show_entries", "format=duration",
      "-of", "json",
      "video.mp4",
    ],
    { encoding: "utf8" }
  );
  const probe = JSON.parse(out);
  console.log("ffprobe:", JSON.stringify(probe, null, 2));
  const video = probe.streams.find((s) => s.codec_type === "video");
  if (!video) throw new Error("no video stream in video.mp4");
  if (video.codec_name !== "h264") throw new Error(`codec is ${video.codec_name}, expected h264`);
  if (video.width !== 1920 || video.height !== 1080) {
    throw new Error(`size is ${video.width}x${video.height}, expected 1920x1080`);
  }
  if (video.r_frame_rate !== "30/1") throw new Error(`fps is ${video.r_frame_rate}, expected 30/1`);
  const dur = parseFloat(probe.format.duration);
  if (dur < 13.9 || dur > 14.1) throw new Error(`duration is ${dur}s, expected ~14s`);
  console.log(`VERIFIED: video.mp4 ${dur}s, 1920x1080, 30fps, h264`);
  // Last frame, to check the code sits in the white field.
  run("ffmpeg", [
    "-y", "-sseof", "-0.1",
    "-i", "video.mp4",
    "-frames:v", "1",
    "last-frame.png",
  ]);
  console.log("last frame saved: last-frame.png");
}

async function main() {
  console.log("CREATIVE: 'Nine seconds before the deadline' — 14s, 1920x1080, 30fps countdown video (title 0-2.5s, countdown 9->1 with captions 2.5-11.5s, frozen 0/CLOSED under the official 16:9 referral end card 11.5-14s, code fhhchmnw typed into the field).");
  await ensureAssets();
  renderBase();
  renderFinal();
  verify();
  console.log("DONE: video.mp4 ready");
}

main().catch((err) => {
  console.error("FAILED:", err.message);
  process.exit(1);
});
