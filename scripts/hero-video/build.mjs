/**
 * 홈 첫 장면 배경 영상 만들기 — 원본(윤정블로그/영상편집/관련영상)에서 글자·로고가 없는 자리만 잘라 다섯 편으로 잇는다.
 *
 * - 원본의 아래 자막, 왼쪽 위 로고, 방송 이름표가 화면에 들어오지 않게 장면마다 자를 자리(y0~y1, 가운데 x)를 정했다.
 * - 데스크톱용 3:2(1440×960)와 휴대폰용 4:5(640×800)를 따로 만든다. 소리는 넣지 않는다.
 * - 생성 이미지·자료 화면(졸업 가운, 교실)은 쓰지 않는다. 실제로 찍은 장면만 쓴다.
 * - 그림은 위쪽(PICTURE)에만 넣고 아래는 첫 장면 바탕색으로 스며들게 한다. 그 자리는 화면에서 어두운 그늘과 사진 띠가 덮는 곳이라,
 *   같은 칸에 원본을 더 넓게 담을 수 있다(인물이 지나치게 커 보이던 것, 2026-12-27).
 * - 영상은 7일 캐시(public/_headers)라 내용을 바꾸면 파일 이름도 바꾼다.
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

/** 파일 높이 가운데 그림이 차지하는 몫과, 그림 아래쪽이 바탕색으로 스며드는 몫 */
const PICTURE = { pc: 0.74, m: 0.66 };
const MELT = { pc: 0.16, m: 0.2 };
const GROUND = { pc: "0x0a1623", m: "0x0d1b2d" };

// y는 위쪽 이름표(12.5%까지)와 아래 자막(83%부터)을 뺀 범위
const JOB = { file: "introduceMyJob.mp4", w: 3840, h: 2160, y: [0.128, 0.826] };
const TREND = { file: "조영구의트렌드핫이슈.mp4", w: 1920, h: 1080, y: [0.145, 1], fps30: true };
const LECTURE = { file: "강의진행.mp4", w: 3840, h: 2160, y: [0.128, 0.826] };
const MBC = { file: "MBC뉴스인터뷰.mp4", w: 1920, h: 1080, y: [0, 0.765] };

/** at~to: 원본 초, x: 데스크톱 가운데(0~1), mx: 휴대폰 가운데, slow: 느리게(1.5면 1.5배 길이, 30프레임 원본은 1.8부터 중간 프레임을 만들어 끊기지 않게) */
export const REELS = [
  {
    // 의뢰인과 마주 앉은 넓은 장면(상대방 얼굴은 원본에서 흐리게 처리됨)
    name: "홈-상담장면",
    // 마지막은 인터뷰를 마치며 웃는 짧은 순간(자막이 사라진 뒤 ~ 다음 장면 전)
    shots: [
      { ...TREND, at: 118.6, to: 120.35, x: 0.5, mx: 0.52, slow: 2.3 },
      { ...TREND, at: 403.51, to: 403.86, x: 0.55, mx: 0.62, slow: 4.6 },
    ],
  },
  {
    name: "홈-서류작성",
    shots: [
      { ...TREND, at: 62.95, to: 64.45, x: 0.5, mx: 0.55, slow: 2 },
      { ...JOB, at: 57.3, to: 59.3, x: 0.6, mx: 0.62, slow: 1.4 },
    ],
  },
  {
    name: "홈-법원업무",
    shots: [
      { ...JOB, at: 124.15, to: 127.4, x: 0.48, mx: 0.47 },
      { ...JOB, at: 155.6, to: 157.7, x: 0.55, mx: 0.55 },
      // 79초대는 인물이 가까워 머리끝이 로고 띠 바로 아래까지 올라온다. 머리가 화면 안에 들어오는 80초부터 쓴다.
      { ...JOB, at: 80.0, to: 81.16, x: 0.44, mx: 0.38, slow: 1.5 },
    ],
  },
  {
    name: "홈-강의현장",
    shots: [
      { ...LECTURE, at: 1.9, to: 3.9, x: 0.52, mx: 0.56, slow: 1.5 },
      { ...LECTURE, at: 0.9, to: 1.78, x: 0.5, mx: 0.52, slow: 2 },
      { ...JOB, at: 93.85, to: 94.95, x: 0.5, mx: 0.35, slow: 2, y: [0.128, 0.78] },
    ],
  },
  {
    name: "홈-MBC출연",
    // 원본이 처음부터 끝까지 얼굴 가까이 찍혀 있다. 전체 폭을 담아 작게 앉히고(p·top), 방송사 로고가 있는 양 끝은
    // 바탕색으로 스며들게 한다(sides: 왼쪽 끝·시작, 오른쪽 시작·끝)
    shots: [
      { ...MBC, at: 4.4, to: 10.6, x: 0.5, mx: 0.52, p: { pc: 0.58, m: 0.5 }, top: { pc: 0.06, m: 0.05 }, sides: { pc: [0.18, 0.31, 0.72, 0.84] } },
    ],
  },
];

/** 서로 다른 카메라 색을 한 톤으로 — 밝은 곳을 살짝 누르고 따뜻하게 */
const GRADE = "eq=contrast=1.03:saturation=0.94:gamma=0.97,colorbalance=rm=0.015:bm=-0.02:rh=0.01:bh=-0.02";

/** 자르기 → 색 → 아래쪽을 바탕색으로 스며들게 덧대기. 결과는 [w, h] 크기 */
function picture(shot, kind) {
  const [w, h] = SIZES[kind];
  const ph = Math.round((h * (shot.p?.[kind] ?? PICTURE[kind])) / 2) * 2;
  const melt = Math.round(h * MELT[kind]);
  const ch = Math.floor(((shot.y[1] - shot.y[0]) * shot.h) / 2) * 2;
  // 원본 폭보다 넓게 담아야 하면 원본 전체를 줄여 가운데에 놓는다
  const need = (ch * w) / ph;
  const cw = Math.floor(Math.min(shot.w, need) / 2) * 2;
  const pw = need > shot.w ? Math.round((w * shot.w) / need / 2) * 2 : w;
  const top = Math.round((h * (shot.top?.[kind] ?? 0)) / 2) * 2;
  const center = kind === "pc" ? shot.x : shot.mx;
  const cx = Math.round(Math.min(shot.w - cw, Math.max(0, center * shot.w - cw / 2)));
  const rgb = [2, 4, 6].map((i) => parseInt(GROUND[kind].slice(i, i + 2), 16));
  // 그림 끝 melt 높이만큼 부드럽게 바탕색으로
  let k = `pow(clip((Y-${top + ph - melt})/${melt},0,1),1.6)`;
  if (top) k = `max(${k},pow(clip((${top + Math.round(h * 0.14)}-Y)/${Math.round(h * 0.14)},0,1),1.3))`;
  const sides = shot.sides?.[kind]?.map((v) => Math.round(v * w));
  if (sides) {
    const [l0, l1, r0, r1] = sides;
    k = `max(${k},max(clip((${l1}-X)/${l1 - l0},0,1),clip((X-${r0})/${r1 - r0},0,1)))`;
  }
  const mix = ["r", "g", "b"].map((c, i) => `${c}='p(X,Y)*(1-${k})+${rgb[i]}*${k}'`).join(":");
  return [
    `crop=${cw}:${ch}:${cx}:${Math.round(shot.y[0] * shot.h)}`,
    `scale=${pw}:${ph}:flags=lanczos`,
    "setsar=1",
    GRADE,
    `pad=${w}:${h}:${(w - pw) / 2}:${top}:color=${GROUND[kind]}`,
    "format=gbrp",
    `geq=${mix}`,
  ].join(",");
}

function run(args) {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr || `ffmpeg 종료 ${r.status}`);
}

const stills = process.argv.find((a) => a.startsWith("--stills="))?.slice(9);
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);

for (const reel of REELS.filter((r) => !only || r.name === only)) {
  for (const kind of Object.keys(SIZES)) {
    if (stills) {
      mkdirSync(stills, { recursive: true });
      for (const [i, s] of reel.shots.entries()) {
        for (const [j, t] of [s.at, (s.at + s.to) / 2, s.to].entries()) {
          run(["-ss", String(t), "-i", path.join(SRC, s.file), "-frames:v", "1", "-vf", `${picture(s, kind)},scale=-2:360`, "-q:v", "3", path.join(stills, `${reel.name}-${kind}-${i}${j}.jpg`)]);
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
      chains.push(`[${i}:v]${slow >= 1.8 && s.fps30 ? `minterpolate=fps=${FPS * 2}:mi_mode=mci:mc_mode=aobmc:vsbmc=1,` : ""}setpts=${slow}*(PTS-STARTPTS),fps=${FPS},${picture(s, kind)},format=yuv420p,settb=1/${FPS}[v${i}]`);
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
