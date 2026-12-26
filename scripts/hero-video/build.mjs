/**
 * 홈 첫 장면 배경 영상 만들기 — 원본(윤정블로그/영상편집/관련영상)에서 글자·로고가 없는 자리만 잘라 네 편으로 잇는다.
 *
 * - 원본의 아래 자막, 왼쪽 위 로고, 방송 이름표가 화면에 들어오지 않게 장면마다 자를 자리(y0~y1, 가운데 x)를 정했다.
 * - 데스크톱용 3:2(1440×960)와 휴대폰용 4:5(640×800)를 따로 만든다. 소리는 넣지 않는다.
 * - 생성 이미지·자료 화면(졸업 가운, 교실)은 쓰지 않는다. 실제로 찍은 장면만 쓴다.
 * - 첫 프레임을 포스터로 뽑아 영상이 시작될 때 화면이 튀지 않는다.
 *
 * 쓰는 법: FFMPEG=<ffmpeg 경로> node scripts/hero-video/build.mjs [--stills=<검토 폴더>] [--only=<편 이름>]
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";

const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const SRC = process.env.VIDEO_DIR ?? "C:/Users/your1/Desktop/윤정블로그/영상편집/관련영상";
const PUBLIC = path.join(process.cwd(), "public");
const FPS = 30;
const FADE = 0.35;
const SIZES = { pc: [1440, 960], m: [640, 800] };
/** 화질(crf)과 상한 — 첫 화면에서 바로 받는 파일이라 무겁지 않게 */
const RATE = { pc: ["27", "2200k"], m: ["27", "900k"] };

// y는 위쪽 이름표(12.5%까지)와 아래 자막(83%부터)을 뺀 범위
const JOB = { file: "introduceMyJob.mp4", w: 3840, h: 2160, y: [0.13, 0.815] };
const TREND = { file: "조영구의트렌드핫이슈.mp4", w: 1920, h: 1080, y: [0.115, 1] };
const LECTURE = { file: "강의진행.mp4", w: 3840, h: 2160, y: [0.13, 0.815] };
const MBC = { file: "MBC뉴스인터뷰.mp4", w: 1920, h: 1080, y: [0.03, 0.755] };

/** at~to: 원본 초, x: 데스크톱 가운데(0~1), mx: 휴대폰 가운데, slow: 느리게(1.5면 1.5배 길이) */
export const REELS = [
  {
    name: "홈-상담",
    shots: [
      { ...TREND, at: 52.1, to: 53.85, x: 0.52, mx: 0.52, slow: 1.5 },
      { ...TREND, at: 118.1, to: 120.35, x: 0.46, mx: 0.4, slow: 1.25, y: [0.17, 1] },
    ],
  },
  {
    name: "홈-법원현장",
    shots: [
      { ...JOB, at: 124.15, to: 127.4, x: 0.48, mx: 0.47 },
      { ...JOB, at: 155.6, to: 157.7, x: 0.55, mx: 0.55 },
      // 79초대는 인물이 가까워 머리끝이 로고 띠 바로 아래까지 올라온다. 머리가 화면 안에 들어오는 80초부터 쓴다.
      { ...JOB, at: 80.0, to: 81.16, x: 0.44, mx: 0.38, slow: 1.5 },
    ],
  },
  {
    name: "홈-강의",
    shots: [
      { ...LECTURE, at: 1.9, to: 3.9, x: 0.52, mx: 0.56, slow: 1.5 },
      { ...LECTURE, at: 0.9, to: 1.78, x: 0.5, mx: 0.52, slow: 2 },
      { ...JOB, at: 93.85, to: 94.95, x: 0.45, mx: 0.35, slow: 2 },
    ],
  },
  {
    name: "홈-부산MBC인터뷰",
    shots: [{ ...MBC, at: 4.4, to: 10.6, x: 0.56, mx: 0.56 }],
  },
];

/** 서로 다른 카메라 색을 한 톤으로 — 밝은 곳을 살짝 누르고 따뜻하게 */
const GRADE = "eq=contrast=1.03:saturation=0.94:gamma=0.97,colorbalance=rm=0.015:bm=-0.02:rh=0.01:bh=-0.02";

function crop(shot, [w, h], center) {
  const ch = Math.floor(((shot.y[1] - shot.y[0]) * shot.h) / 2) * 2;
  const cw = Math.floor(Math.min(shot.w, (ch * w) / h) / 2) * 2;
  const cx = Math.round(Math.min(shot.w - cw, Math.max(0, center * shot.w - cw / 2)));
  return `crop=${cw}:${ch}:${cx}:${Math.round(shot.y[0] * shot.h)},scale=${w}:${h}:flags=lanczos,setsar=1`;
}

function run(args) {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr || `ffmpeg 종료 ${r.status}`);
}

const stills = process.argv.find((a) => a.startsWith("--stills="))?.slice(9);
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);

for (const reel of REELS.filter((r) => !only || r.name === only)) {
  for (const [kind, size] of Object.entries(SIZES)) {
    if (stills) {
      mkdirSync(stills, { recursive: true });
      for (const [i, s] of reel.shots.entries()) {
        for (const [j, t] of [s.at, (s.at + s.to) / 2, s.to].entries()) {
          run(["-ss", String(t), "-i", path.join(SRC, s.file), "-frames:v", "1", "-vf", `${crop(s, size, kind === "pc" ? s.x : s.mx)},${GRADE},scale=-2:360`, "-q:v", "3", path.join(stills, `${reel.name}-${kind}-${i}${j}.jpg`)]);
        }
      }
      continue;
    }
    const inputs = [];
    const chains = [];
    const lengths = [];
    for (const [i, s] of reel.shots.entries()) {
      const slow = s.slow ?? 1;
      inputs.push("-ss", String(s.at), "-t", String(s.to - s.at), "-i", path.join(SRC, s.file));
      chains.push(`[${i}:v]${crop(s, size, kind === "pc" ? s.x : s.mx)},${GRADE},setpts=${slow}*(PTS-STARTPTS),fps=${FPS},format=yuv420p,settb=1/${FPS}[v${i}]`);
      lengths.push((s.to - s.at) * slow);
    }
    // 장면 사이는 짧게 겹친다
    let last = "v0";
    let total = lengths[0];
    for (let i = 1; i < lengths.length; i++) {
      chains.push(`[${last}][v${i}]xfade=transition=fade:duration=${FADE}:offset=${(total - FADE - 0.04).toFixed(3)}[x${i}]`);
      last = `x${i}`;
      total += lengths[i] - FADE - 0.04;
    }
    const suffix = kind === "pc" ? "" : "-휴대폰";
    const out = path.join(PUBLIC, "video", `${reel.name}${suffix}.mp4`);
    run([...inputs, "-filter_complex", chains.join(";"), "-map", `[${last}]`, "-an", "-c:v", "libx264", "-profile:v", "high", "-preset", "veryslow", "-crf", RATE[kind][0], "-maxrate", RATE[kind][1], "-bufsize", "3000k", "-g", "60", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", out]);
    const poster = path.join(PUBLIC, "image", `영상-${reel.name}${suffix}-첫장면.jpg`);
    run(["-i", out, "-frames:v", "1", "-q:v", "2", poster]);
    console.log(path.basename(out), `${total.toFixed(1)}초`, `${Math.round(statSync(out).size / 1024)}KB`);
  }
}
