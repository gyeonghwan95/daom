/**
 * 설치된 Chrome(또는 Edge)을 화면 없이 띄워 out/의 빌드 화면을 실제로 열어 보는 작은 도구.
 * 새 패키지 없이 Node 내장 WebSocket으로 DevTools Protocol을 쓴다. 전수 점검 스크립트에서만 쓴다(빌드에는 들어가지 않음).
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

/** out/ 정적 서버 — 주소 끝에 .html이 없어도 찾는다(Cloudflare Pages와 같게) */
export async function serveOut(root, port = 0) {
  const server = http.createServer((req, res) => {
    let name = "/";
    try {
      name = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      /* 잘못된 주소는 404 */
    }
    const base = path.join(root, name);
    const file = [base, `${base}.html`, path.join(base, "index.html")].find(
      (f) => f.startsWith(path.resolve(root)) && fs.existsSync(f) && fs.statSync(f).isFile(),
    );
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

export async function launchChrome(extraArgs = []) {
  const exe = BROWSERS.find((file) => fs.existsSync(file));
  if (!exe) throw new Error("Chrome이나 Edge를 찾지 못했습니다. CHROME_PATH로 경로를 알려 주세요.");
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "daom-chrome-"));
  const child = spawn(
    exe,
    ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars=false", ...extraArgs, "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const wsUrl = await new Promise((resolve, reject) => {
    let log = "";
    const timer = setTimeout(() => reject(new Error(`Chrome 시작 실패\n${log}`)), 20000);
    child.stderr.on("data", (chunk) => {
      log += chunk;
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(log);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  let seq = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p?.reject(new Error(`${p.method}: ${msg.error.message}`));
      else p?.resolve(msg.result);
    } else listeners.forEach((fn) => fn(msg));
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      seq += 1;
      pending.set(seq, { resolve, reject, method });
      ws.send(JSON.stringify({ id: seq, method, params, sessionId }));
    });

  const newPage = async () => {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    await call("Page.enable");
    await call("Runtime.enable");
    const page = {
      call,
      on: (fn) => {
        const wrapped = (msg) => msg.sessionId === sessionId && fn(msg);
        listeners.add(wrapped);
        return () => listeners.delete(wrapped);
      },
      once: (method, timeout = 30000) =>
        new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            listeners.delete(fn);
            reject(new Error(`${method} 시간 초과`));
          }, timeout);
          const fn = (msg) => {
            if (msg.sessionId !== sessionId || msg.method !== method) return;
            clearTimeout(timer);
            listeners.delete(fn);
            resolve(msg.params);
          };
          listeners.add(fn);
        }),
      goto: async (url, event = "Page.loadEventFired") => {
        const loaded = page.once(event);
        await call("Page.navigate", { url });
        await loaded;
      },
      eval: async (expression) => {
        const result = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (result.exceptionDetails) {
          throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        }
        return result.result.value;
      },
      close: () => send("Target.closeTarget", { targetId }),
    };
    return page;
  };

  const close = async () => {
    await send("Browser.close").catch(() => undefined);
    await new Promise((resolve) => {
      if (child.exitCode !== null) resolve();
      else {
        child.once("exit", resolve);
        setTimeout(resolve, 4000);
      }
    });
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      /* 임시 폴더가 잠겨 있으면 그대로 둔다 */
    }
  };
  return { newPage, close };
}
