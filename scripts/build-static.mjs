#!/usr/bin/env node
/**
 * Static export build → out/ (Cloudflare Pages 등).
 * API routes are temporarily stashed because `output: export` does not support them.
 * Server build with admin API: `npm run build:server`
 */
import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.join(ROOT, "src/app/api");
const backupDir = path.join(ROOT, "src/app/_api_static_backup");
let stashedApi = false;

/**
 * 운영 안전장치: 네이버 스마트플레이스 kill-switch가 켜져(=CTA 숨김) 있는 채로 배포되면 빌드 로그에 크게 알린다.
 * 배포를 막지는 않는다. 환경변수와 .env 파일을 함께 본다.
 */
function warnIfSmartPlaceDisabled() {
  const KEY = "NEXT_PUBLIC_NAVER_SMARTPLACE_ENABLED";
  const readFromFile = (file) => {
    try {
      const lines = fs.readFileSync(path.join(ROOT, file), "utf8").split("\n");
      const hit = lines.map((l) => l.trim()).find((l) => l.startsWith(KEY + "="));
      return hit ? hit.slice(KEY.length + 1).trim().replace(/^["']|["']$/g, "") : undefined;
    } catch {
      return undefined;
    }
  };
  const value = String(process.env[KEY] ?? readFromFile(".env.local") ?? readFromFile(".env") ?? "").toLowerCase();
  if (value === "0" || value === "false" || value === "off") {
    console.warn(
      "\n[build:warn] " + KEY + "=" + value + " — 네이버 예약·지도 CTA가 모두 숨겨집니다.\n" +
        "             모바일 하단바는 예약 자리에 '간편문의'가 들어갑니다. 의도한 배포가 아니면 값을 지우고 다시 빌드하세요.\n",
    );
  }
}
warnIfSmartPlaceDisabled();

function sleepSync(ms) {
  try {
    if (process.platform === "win32") {
      execSync(`ping -n ${Math.max(2, Math.ceil(ms / 1000) + 1)} 127.0.0.1 >nul`, {
        stdio: "ignore",
      });
    } else {
      execSync(`sleep ${Math.max(1, Math.ceil(ms / 1000))}`, { stdio: "ignore" });
    }
  } catch {
    // ignore
  }
}

function removeDirWithRetry(target, retries = 5) {
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
      }
      if (!fs.existsSync(target)) return true;
    } catch {
      // Windows dev lock 등
    }
    sleepSync(400 * (attempt + 1));
  }
  return !fs.existsSync(target);
}

function stashApiRoutes() {
  if (!fs.existsSync(apiDir)) return;

  if (fs.existsSync(backupDir)) {
    fs.rmSync(backupDir, { recursive: true, force: true });
  }

  fs.cpSync(apiDir, backupDir, { recursive: true });

  if (removeDirWithRetry(apiDir)) {
    stashedApi = true;
    return;
  }

  try {
    fs.renameSync(apiDir, backupDir);
    stashedApi = true;
    return;
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error ? error.code : "";
    if (code === "EPERM" || code === "EBUSY") {
      console.error(
        "\n[build-static] API 폴더를 임시 이동할 수 없습니다. `npm run dev`를 중지한 뒤 다시 빌드해 주세요.\n",
      );
    }
    throw error;
  }
}

function restoreApiRoutes() {
  if (!stashedApi) return;

  if (fs.existsSync(backupDir)) {
    if (fs.existsSync(apiDir)) {
      removeDirWithRetry(apiDir);
    }

    if (!fs.existsSync(apiDir)) {
      try {
        fs.renameSync(backupDir, apiDir);
      } catch {
        fs.cpSync(backupDir, apiDir, { recursive: true });
        removeDirWithRetry(backupDir);
      }
    } else {
      fs.cpSync(backupDir, apiDir, { recursive: true });
      removeDirWithRetry(backupDir);
    }
  }

  stashedApi = false;
}

stashApiRoutes();

try {
  // Pages Functions용 공용 로직 동기화 (src → functions/_lib)
  const coreSrc = path.join(ROOT, "src/lib/quick-inquiry/core");
  const coreDest = path.join(ROOT, "functions/_lib/quick-inquiry");
  if (fs.existsSync(coreSrc)) {
    fs.mkdirSync(coreDest, { recursive: true });
    fs.cpSync(coreSrc, coreDest, { recursive: true });
  }

  // next/image 커스텀 로더가 가리키는 폭별 WebP 파생본 (public/_img/)
  execSync("node scripts/optimize-images.mjs", { stdio: "inherit", cwd: ROOT });
  // 변형(OG 포함)을 만든 뒤 이미지 내용 해시 목록을 다시 만든다 — 검색엔진용 이미지 주소의 ?v= 값
  execSync("node scripts/generate-asset-versions.mjs", { stdio: "inherit", cwd: ROOT });

  const nextDir = path.join(ROOT, ".next");
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
  }

  // Cloudflare Pages: Next 16 기본 Turbopack이 대량 라우트(~1800)에서
  // "Creating an optimized production build" 이후 로그 없이 행(hang)되는 사례가 있음.
  // → 프로덕션 정적 export는 webpack 강제. 리다이렉트는 public/_redirects.
  console.log(
    "\n[build-static] next build --webpack 시작 (STATIC_EXPORT=true, output: export)",
  );
  console.log(
    "[build-static] CF에서 Turbopack hang 회피 — 컴파일 후 Generating static pages (~1800) 진행\n",
  );

  execSync("npx --yes next build --webpack", {
    stdio: "inherit",
    cwd: ROOT,
    env: {
      ...process.env,
      STATIC_EXPORT: "true",
      NEXT_TELEMETRY_DISABLED: "1",
      // CF Pages 등 메모리 여유 확보 (OOM으로 로그 없이 끊기는 경우 완화)
      NODE_OPTIONS:
        process.env.NODE_OPTIONS?.includes("max-old-space-size")
          ? process.env.NODE_OPTIONS
          : [process.env.NODE_OPTIONS, "--max-old-space-size=4096"]
              .filter(Boolean)
              .join(" "),
    },
  });

  const outDir = path.join(ROOT, "out");
  if (!fs.existsSync(outDir)) {
    console.error("\n[build-static] 빌드는 완료됐지만 out/ 폴더가 없습니다.\n");
    restoreApiRoutes();
    process.exit(1);
  }

  // Cloudflare Pages Git 빌드와 GitHub Actions가 같은 커밋을 가리키는지 확인한다.
  let commit = process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA;
  if (!commit) {
    try {
      commit = execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: ROOT,
        encoding: "utf8",
      }).trim();
    } catch {
      commit = "unknown";
    }
  }
  fs.writeFileSync(
    path.join(outDir, "deploy-version.json"),
    `${JSON.stringify({ commit })}\n`,
    "utf8",
  );
  console.log(`[build-static] deploy-version.json → ${commit}`);

  // Cloudflare Pages 배포 파일 수 한도(20,000) — 넘으면 배포가 실패하므로 빌드에서 먼저 막는다(2026-12-06)
  {
    let files = 0;
    (function count(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) count(path.join(dir, entry.name));
        else files += 1;
      }
    })(outDir);
    if (files >= 20000) {
      console.error(`\n[build-static] out/ 파일 ${files}개 — Cloudflare Pages 한도 20,000을 넘었습니다. 이미지 파생본 단계를 줄이세요.\n`);
      // process.exit는 finally를 건너뛰어 src/app/api가 _api_static_backup으로 옮겨진 채 남는다(2026-12-07) — 되돌린 뒤 종료
      restoreApiRoutes();
      process.exit(1);
    }
    console.log(`[build-static] out/ 파일 ${files}개${files >= 19000 ? " — 한도 20,000에 가깝습니다" : ""}`);
  }

  // 다음 웹마스터도구 소유확인 PIN. robots.ts(MetadataRoute)는 주석 줄을 낼 수 없어 빌드 후 덧붙인다.
  const daumWebmasterPin =
    "#DaumWebMasterTool:a33efeb06d5866b650e4d43cac2d1ed0c031773680b33a86d7804bc74f469286:IvLhJkVn51ozGzUxUVcQlQ==";
  const robotsOut = path.join(outDir, "robots.txt");
  if (fs.existsSync(robotsOut)) {
    const robots = fs.readFileSync(robotsOut, "utf8");
    if (!robots.includes(daumWebmasterPin)) {
      fs.writeFileSync(robotsOut, `${robots.trimEnd()}\n\n${daumWebmasterPin}\n`, "utf8");
    }
    console.log("[build-static] robots.txt ← Daum 웹마스터도구 PIN");
  }

  // Footer-before-Main 정적 HTML 보정 (page 트리 Footer와 이중 안전망)
  execSync("node scripts/fix-html-dom-order.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });

  // 빌드된 HTML의 robots·canonical 기준으로 사이트맵에서 noindex·비자기 canonical 페이지를 뺀다
  execSync("node scripts/sync-sitemap-with-rendered.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });

  // AI 에이전트용 전체 페이지 목록(out/llms-pages.txt) — 동기화된 사이트맵과 빌드된 제목·설명 기준
  execSync("node scripts/generate-llms-pages.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });

  execSync("node scripts/validate-out-routes.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });

  execSync("node scripts/validate-sitemap.mjs --out", {
    stdio: "inherit",
    cwd: ROOT,
  });

  execSync("node scripts/seo-validate.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });

  execSync("node scripts/check-seo-dom-order.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });

  // 홈 제목·설명·이미지 설명·연관채널이 네이버 공식 가이드 기준에 맞는지
  execSync("node scripts/check-naver-official.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });

  // 받침과 맞지 않는 조사("상속등기을", "지급명령를")가 템플릿에서 다시 나오지 않는지 알린다(빌드는 막지 않음)
  execSync("node scripts/check-korean-particles.mjs", {
    stdio: "inherit",
    cwd: ROOT,
  });
} finally {
  restoreApiRoutes();
}
