"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { useOptionalQuickInquiry } from "@/components/quick-inquiry/QuickInquiryProvider";
import { AltChannelButton } from "@/components/conversion/InquiryAltChannels";
import { useConsultationAvailability } from "@/hooks/useConsultationAvailability";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import { CONTACT_INQUIRY_PATH } from "@/lib/consultation-inquiry";
import { buildChatText, pageTopic, readPageHeading } from "@/lib/consult-wizard/page-topic";
import { buildShareUrl, getShareCopy } from "@/lib/share/page-share";
import { buildSentenceShareUrl, contextHead, contextTail, parseSentenceMark, sentenceMark, type FragmentContext } from "@/lib/share/text-fragment";
import { askGroups, scoreText } from "@/lib/readability/page-ask";
import { bodyBlocks, readBlock, reducedMotion, revealInPanel, sectionsOf, sentenceRange, unwrap, wrappableSentences } from "@/lib/readability/body-dom";
import { createSummaryMatcher, pickKeyLines, type KeyBlock, type KeyLineKind } from "@/lib/readability/key-lines";
import { KeyRail } from "@/components/readability/KeyRail";

/**
 * 읽는 만큼 그어지는 핵심 밑줄(2026-12-25, S등급 ①②④).
 *
 * ① 본문에서 고른 핵심 문장(lib/readability/key-lines.ts) 3~5개를 <span class="key-line">으로 감싸고,
 *    문장이 화면 아래에서 읽는 자리(화면 절반)까지 올라오는 동안 붓펜으로 긋듯 왼쪽부터 밑줄이 차오른다.
 *    여러 줄 문장은 첫 줄 끝까지 그은 뒤 다음 줄로 넘어간다(배경이 한 줄로 이어 붙는 slice 성질).
 *    금빛 = 핵심, 붉은 인주 = 놓치면 불이익. 한 번 그은 줄은 위로 되돌아가도 지워지지 않는다(읽은 표시).
 * ② 첫 화면 '핵심 요약' 확인 항목과 이어진 문장이면 요약 줄 끝에 "본문에서 보기", 본문 문장 끝에 "요약"이 붙어 서로 오간다.
 *    도착하면 그 문장 밑줄이 처음부터 다시 그어지고 잠깐 금빛이 비친다.
 * ④ 글 끝(상담 전화 위)에 '이 글의 핵심 n가지' 카드 — 읽은 문장은 인장, 안 읽은 문장은 누르면 그 자리로.
 *    "이 내용으로 상담 남기기"는 글 제목과 그 문장들을 상담 창 맨 위에 체크된 채로 넘긴다(한 문장씩 뺄 수 있다).
 *    옆에는 카카오톡·네이버톡톡·전화 버튼 — 대화 창 버튼은 같은 내용을 복사해 붙여 넣기만 하면 되게 한다.
 *    그을 문장이 2개가 안 되는 업무 글에도 문장 목록만 뺀 같은 카드가 나온다.
 * ⑤ 본문 문장 끝(“요약” 옆)에 작은 링크 아이콘 — 평소에는 거의 안 보이다가 문장이나 아이콘에 마우스·초점이 오면 또렷해진다.
 *    휴대폰은 문장을 한 번 누르면 나타난다. 누르면 끝 카드와 같은 공유(공유 창 또는 주소 복사), 안내는 그 문장 위에 뜬다.
 * ⑥ 화면 오른쪽 끝 눈금(KeyRail)에 문장 자리를 점으로 찍는다.
 *
 * 서버 HTML 글자는 그대로다 — 화면 준비 뒤 같은 글자를 span으로 감쌀 뿐(TermPeek와 같은 방식).
 * 다른 본문 보강보다 먼저(0.28초) 감싼다: 내 상황 형광펜(0.65초)의 Range가 감싸기 때문에 깨지지 않게.
 * 움직임 줄이기면 처음부터 다 그어 둔다. 지원 안 하는 기능은 없다 — 스크롤 위치로 직접 셈해 모든 브라우저에서 같다.
 */

const SUMMARY_ITEMS = ".article-summary__list > li, .readability-summary__item";
const RUN_DELAY = 280;
/** 긋지 않는 화면 — 상담·검색·약관·후기·소개·계산기·강의(읽고 판단하는 안내 글이 아니다) */
const PATH_SKIP =
  /^\/(?:contact|상담|1분간편상담|search|privacy|terms|이용약관|개인정보처리방침|reviews|about|tools|admin|lectures|강의이력)(?:\/|$)|강의|특강|교육|강사/;

function decodePath(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
const MIN_RECAP = 2;

/** 밑줄이 차오르는 구간: 문장 윗변이 화면 높이의 90% → 50%를 지날 때 */
const DRAW_FROM = 0.9;
const DRAW_TO = 0.5;
/** 펜 끝이 스크롤을 따라오는 시간 상수(ms) — 프레임 수가 아니라 시간으로 셈해 느린 기기에서도 같은 빠르기 */
const LAG = 110;
const LAG_REPLAY = 300;

type Line = {
  el: HTMLSpanElement;
  text: string;
  mark: string;
  context: FragmentContext;
  kind: KeyLineKind;
  shown: number;
  target: number;
  lag: number;
  near: boolean;
  read: boolean;
};

const LINK_ICON =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.6 9.4a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.8.8M9.4 6.6a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.8-.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

type RecapLine = { text: string; kind: KeyLineKind; read: boolean };

/** 화면 가운데로 부드럽게 옮기고, 도착하면 done — 이미 그 자리면 바로, scrollend가 없는 브라우저는 시간으로 */
function smoothTo(el: HTMLElement, done: () => void) {
  revealInPanel(el);
  const rect = el.getBoundingClientRect();
  const delta = rect.top + rect.height / 2 - window.innerHeight / 2;
  const reduced = reducedMotion();
  el.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
  if (reduced || Math.abs(delta) < 4) {
    done();
    return;
  }
  // 도착 판정은 시간이 아니라 자리로 — 그 문장이 화면 가운데 근처에 오면(scrollend 또는 짧은 간격 확인) done.
  // 긴 거리·느린 기기에서 스크롤이 끝나기 전에 다시 긋지 않게, 사용자가 중간에 다른 곳으로 굴리면 6초 뒤 포기한다.
  let finished = false;
  let poll = 0;
  const started = performance.now();
  const arrived = () => {
    const r = el.getBoundingClientRect();
    return Math.abs(r.top + r.height / 2 - window.innerHeight / 2) < window.innerHeight * 0.2;
  };
  const finish = () => {
    if (finished || !arrived()) return;
    finished = true;
    window.removeEventListener("scrollend", onEnd);
    window.clearInterval(poll);
    done();
  };
  const onEnd = () => finish();
  window.addEventListener("scrollend", onEnd);
  poll = window.setInterval(() => {
    if (performance.now() - started > 6000) {
      finished = true;
      window.removeEventListener("scrollend", onEnd);
      window.clearInterval(poll);
      return;
    }
    // 스크롤이 멈췄고 자리에 왔으면(scrollend가 없는 브라우저 포함)
    const y = window.scrollY;
    window.requestAnimationFrame(() => {
      if (window.scrollY === y) finish();
    });
  }, 180);
}

function flash(el: HTMLElement) {
  el.classList.remove("is-called");
  void el.offsetWidth;
  el.classList.add("is-called");
  window.setTimeout(() => el.classList.remove("is-called"), 1900);
}

export function KeyLines() {
  const pathname = usePathname();
  const uid = useId();
  const inquiry = useOptionalQuickInquiry();
  // 페이지 주소와 묶어 둔다 — 다른 페이지로 옮기면 지난 페이지 카드는 저절로 안 보인다(효과 안에서 지우지 않아도 됨)
  const [state, setState] = useState<{ path: string; topic: string; lines: RecapLine[] }>({ path: "", topic: "", lines: [] });
  const [inView, setInView] = useState("");
  const recap = useMemo(() => (state.path === pathname ? state.lines : []), [state, pathname]);
  const topic = state.path === pathname ? state.topic : "";
  const { isOpen, isResolved } = useConsultationAvailability();
  const recapIn = inView === pathname;
  const recapRef = useRef<HTMLElement>(null);
  /** 화면 쪽 밑줄 목록 — 끝 카드에서 그 문장으로 갈 때 쓴다 */
  const jumpRef = useRef<(index: number) => void>(() => undefined);
  const shareRef = useRef<(index: number) => void>(() => undefined);
  const elementsRef = useRef<HTMLElement[]>([]);
  const [shareNote, setShareNote] = useState("");

  useEffect(() => {
    const root = document.getElementById("main-content");
    if (!root || PATH_SKIP.test(decodePath(pathname))) return;
    const lines: Line[] = [];
    const added: HTMLElement[] = [];
    const linkedSummaries: HTMLElement[] = [];
    /** 고를 때 쓴 요약 줄 목록(보이는 줄만) — "요약" 꼬리표가 같은 번호로 돌아가게 */
    let summaryList: HTMLElement[] = [];
    /** 문장 위 복사 안내 — 화면 낭독기도 읽도록 처음부터 빈 채로 둔다 */
    let note: HTMLElement | null = null;
    let noteTimer = 0;
    let frame = 0;
    let last = 0;
    let observer: IntersectionObserver | null = null;
    let cancelled = false;

    const markRead = (index: number) => {
      setState((prev) =>
        prev.path === pathname ? { ...prev, lines: prev.lines.map((item, i) => (i === index ? { ...item, read: true } : item)) } : prev,
      );
    };

    const paint = (line: Line) => {
      line.el.style.setProperty("--kl", line.shown.toFixed(4));
    };

    const tick = (now: number) => {
      frame = 0;
      // 쉬었다가 다시 시작하면 한 프레임 길이로 본다
      const dt = last ? Math.min(250, now - last) : 16;
      last = now;
      const vh = window.innerHeight || 1;
      let busy = false;
      lines.forEach((line, index) => {
        if (!line.near && line.shown === line.target) return;
        const rect = line.el.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (vh * DRAW_FROM - rect.top) / (vh * (DRAW_FROM - DRAW_TO))));
        line.target = Math.max(line.target, progress);
        const gap = line.target - line.shown;
        if (gap > 0) {
          line.shown = gap < 0.004 ? line.target : line.shown + gap * (1 - Math.exp(-dt / line.lag));
          paint(line);
          if (line.shown < line.target) busy = true;
        }
        // 화면 안에서 끝까지 그어지면 '읽음'
        if (!line.read && line.shown >= 1 && rect.bottom > 0 && rect.top < vh) {
          line.read = true;
          line.el.dataset.read = "";
          markRead(index);
        }
      });
      if (busy) schedule();
      else last = 0;
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const replay = (line: Line) => {
      flash(line.el);
      if (reducedMotion()) return;
      line.shown = 0;
      line.target = 1;
      line.lag = LAG_REPLAY;
      paint(line);
      schedule();
      window.setTimeout(() => {
        line.lag = LAG;
      }, 1600);
    };

    const focusQuietly = (el: HTMLElement) => {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    };

    const jump = (index: number) => {
      const line = lines[index];
      if (!line) return;
      smoothTo(line.el, () => {
        replay(line);
        focusQuietly(line.el);
      });
    };
    jumpRef.current = jump;

    const hideNote = () => {
      window.clearTimeout(noteTimer);
      note?.removeAttribute("data-on");
    };

    /** 누른 아이콘 바로 위(위가 좁으면 아래)에 안내를 띄운다 — 화면 좌우 밖으로 나가지 않게 */
    const showNote = (anchor: HTMLElement, text: string) => {
      if (!note) return;
      note.textContent = text;
      const r = anchor.getBoundingClientRect();
      const w = note.offsetWidth;
      const h = note.offsetHeight;
      const below = r.top - h - 10 < 72;
      const center = r.left + r.width / 2;
      const left = Math.min(document.documentElement.clientWidth - w - 10, Math.max(10, center - w / 2));
      note.style.left = `${Math.round(left)}px`;
      note.style.top = `${Math.round(below ? r.bottom + 10 : r.top - h - 10)}px`;
      note.style.setProperty("--note-x", `${Math.round(center - left)}px`);
      note.dataset.side = below ? "bottom" : "top";
      note.dataset.on = "";
      window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout(hideNote, 2400);
    };

    /** 휴대폰: 누른 문장의 아이콘만 또렷하게 */
    const reveal = (line?: Line) => {
      lines.forEach((item) => {
        if (item === line) item.el.dataset.open = "";
        else delete item.el.dataset.open;
      });
    };

    // 문장 공유: 페이지 공유 주소 + #kl-표시:~:text=문장 — 받는 분이 열면 그 문장 자리로 바로 온다
    const share = (index: number, anchor?: HTMLElement) => {
      const line = lines[index];
      if (!line) return;
      const url = buildSentenceShareUrl(
        buildShareUrl(window.location.origin, window.location.pathname, getShareCopy(window.location.pathname).audience),
        line.text,
        line.context,
      );
      trackCtaEvent("key-line-share");
      const title = document.querySelector("h1")?.textContent?.trim() || document.title;
      const touch = window.matchMedia("(pointer: coarse)").matches;
      const done = (message: string) => {
        if (anchor) {
          showNote(anchor, message);
          return;
        }
        setShareNote(message);
        window.setTimeout(() => setShareNote(""), 2600);
      };
      if (touch && typeof navigator.share === "function") {
        navigator.share({ title, text: `“${line.text}”\n${title}`, url }).catch(() => undefined);
        return;
      }
      const copy = navigator.clipboard?.writeText(url);
      if (copy) copy.then(() => done(anchor ? "복사했습니다" : "이 문장 주소를 복사했습니다"), () => done("복사하지 못했습니다. 주소창의 주소를 직접 복사해 주세요"));
      else done("복사하지 못했습니다. 주소창의 주소를 직접 복사해 주세요");
    };
    shareRef.current = share;

    /** 공유 주소로 들어왔으면(#kl-표시) 그 문장으로 — 텍스트 조각을 못 읽는 앱 안 브라우저도 같게 */
    const arrive = () => {
      const mark = parseSentenceMark(window.location.hash);
      const line = mark ? lines.find((item) => item.mark === mark) : undefined;
      if (!line) return;
      const r = line.el.getBoundingClientRect();
      const near = Math.abs(r.top + r.height / 2 - window.innerHeight / 2) < window.innerHeight * 0.25;
      if (!near) revealInPanel(line.el);
      if (!near) line.el.scrollIntoView({ block: "center", behavior: "instant" });
      window.requestAnimationFrame(() => replay(line));
    };

    const run = () => {
      if (cancelled) return;
      // 그을 문장이 없어도 글 제목은 알려 둔다 — 상담 버튼 카드는 모든 업무 글에 나온다
      const topic = pageTopic(pathname, readPageHeading());
      setState({ path: pathname, topic, lines: [] });
      const blocks = bodyBlocks(root);
      if (!blocks.length) return;
      const sections = sectionsOf(root, blocks);
      const read = blocks.map(readBlock);
      const keyBlocks: KeyBlock[] = read.map(({ text, pieces }, b) => ({
        section: sections[b],
        // 감쌀 수 없는 문장은 처음부터 후보에서 뺀다
        sentences: wrappableSentences({ text, pieces }),
      }));
      const summaryEls = [...root.querySelectorAll<HTMLElement>(SUMMARY_ITEMS)].filter((el) => el.offsetParent !== null);
      summaryList = summaryEls;
      const summaryTexts = summaryEls.map((el) => (el.textContent ?? "").trim());
      const picks = pickKeyLines(
        keyBlocks,
        summaryTexts.length,
        createSummaryMatcher(summaryTexts, { askGroups, scoreText }),
        summaryTexts,
      );
      if (!picks.length) return;

      const reduced = reducedMotion();
      // 같은 문장이 본문에 두 번 이상이면 앞뒤 글자를 붙여 공유 주소가 엉뚱한 곳을 가리키지 않게
      const whole = read.map((item) => item.text).join("\n");
      for (const pick of picks) {
        const range = sentenceRange(read[pick.block].pieces, pick.sentence);
        if (!range) continue;
        const span = document.createElement("span");
        span.className = "key-line";
        span.dataset.kind = pick.kind;
        try {
          range.surroundContents(span);
        } catch {
          continue;
        }
        const index = lines.length;
        span.dataset.keyLine = String(index);
        const blockText = read[pick.block].text;
        const context: FragmentContext = {};
        if (whole.split(pick.sentence.text).length > 2) {
          const prefix = contextTail(blockText.slice(0, pick.sentence.start));
          if (prefix) context.prefix = prefix;
          else {
            const suffix = contextHead(blockText.slice(pick.sentence.end));
            if (suffix) context.suffix = suffix;
          }
        }
        const line: Line = {
          el: span,
          text: pick.sentence.text,
          mark: sentenceMark(pick.sentence.text),
          context,
          kind: pick.kind,
          shown: reduced ? 1 : 0,
          target: reduced ? 1 : 0,
          lag: LAG,
          near: false,
          read: false,
        };
        paint(line);
        lines.push(line);

        // 문장 끝 도구 자리: [↑ 요약][링크] — 한 덩어리로 줄바꿈되어 서로 겹치거나 따로 떨어지지 않는다
        const tools = document.createElement("span");
        tools.className = "key-line__tools";
        const link = document.createElement("button");
        link.type = "button";
        link.className = "key-line__share";
        link.dataset.keyShare = String(index);
        link.setAttribute("aria-label", "이 문장 주소 공유");
        link.innerHTML = LINK_ICON;
        tools.append(link);
        span.after(tools);
        added.push(tools);

        const summaryEl = pick.summary !== null ? summaryEls[pick.summary] : undefined;
        if (summaryEl) {
          // 요약 줄 끝: 본문 그 문장으로
          const go = document.createElement("button");
          go.type = "button";
          go.className = "summary-jump";
          go.dataset.keyJump = String(index);
          go.setAttribute("aria-label", `${summaryTexts[pick.summary ?? 0]} — 본문 해당 문장으로 이동`);
          go.innerHTML = '<span>본문에서 보기</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v7.2M2.8 6.4 6 9.6l3.2-3.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          summaryEl.append(go);
          summaryEl.classList.add("is-linked");
          linkedSummaries.push(summaryEl);
          added.push(go);
          // 본문 문장 끝: 요약으로 돌아가기
          const back = document.createElement("button");
          back.type = "button";
          back.className = "key-line__tag";
          back.dataset.keyBack = String(pick.summary);
          back.setAttribute("aria-label", "핵심 요약의 해당 줄로 돌아가기");
          back.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2.8M2.8 5.6 6 2.4l3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>요약</span>';
          tools.prepend(back);
        }
      }
      if (!lines.length) return;
      root.dataset.keyLines = String(lines.length);
      elementsRef.current = lines.map((line) => line.el);
      note = document.createElement("div");
      note.className = "key-line-note";
      note.setAttribute("role", "status");
      document.body.append(note);
      added.push(note);
      setState({ path: pathname, topic, lines: lines.map((line) => ({ text: line.text, kind: line.kind, read: false })) });

      // 화면 근처 문장만 매 프레임 셈한다
      if (typeof IntersectionObserver === "undefined") {
        lines.forEach((line) => {
          line.near = true;
        });
      } else {
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const line = lines[Number((entry.target as HTMLElement).dataset.keyLine)];
              if (line) line.near = entry.isIntersecting;
            }
            schedule();
          },
          { rootMargin: "25% 0px 25% 0px" },
        );
        lines.forEach((line) => observer?.observe(line.el));
      }
      schedule();
      arrive();
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const go = target?.closest<HTMLElement>("[data-key-jump]");
      if (go) {
        trackCtaEvent("key-line-summary");
        jump(Number(go.dataset.keyJump));
        return;
      }
      const link = target?.closest<HTMLElement>("[data-key-share]");
      if (link) {
        share(Number(link.dataset.keyShare), link);
        return;
      }
      // 휴대폰: 문장(또는 그 끝 도구 자리)을 누르면 아이콘이 나타나고, 다른 곳을 누르면 숨는다
      if (!target?.closest("a, button")) {
        const near = target?.closest<HTMLElement>(".key-line, .key-line__tools");
        const el = near?.matches(".key-line__tools") ? near.previousElementSibling : near;
        reveal(lines.find((item) => item.el === el));
      }
      const back = target?.closest<HTMLElement>("[data-key-back]");
      if (back) {
        const item = summaryList[Number(back.dataset.keyBack)];
        if (!item) return;
        smoothTo(item, () => {
          flash(item);
          focusQuietly(item);
        });
      }
    };

    const onScroll = () => {
      hideNote();
      schedule();
    };
    const timer = window.setTimeout(run, RUN_DELAY);
    root.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(noteTimer);
      elementsRef.current = [];
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      root.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      jumpRef.current = () => undefined;
      shareRef.current = () => undefined;
      added.forEach((node) => node.remove());
      linkedSummaries.forEach((el) => el.classList.remove("is-linked"));
      lines.forEach(({ el }) => unwrap(el));
      delete root.dataset.keyLines;
    };
  }, [pathname]);

  // 끝 카드가 화면에 들어오면 쪽지들이 차례로 내려앉는다
  const listed = recap.length >= MIN_RECAP;
  const show = listed || Boolean(topic);
  useEffect(() => {
    const el = recapRef.current;
    if (!show || !el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(pathname);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [show, pathname]);

  const send = useCallback(() => {
    trackCtaEvent("key-line-send");
    if (inquiry) {
      inquiry.openInquiry({ source: "cta", note: "글 끝 상담 카드", highlights: listed ? recap.map((line) => line.text) : [] });
      return;
    }
    window.location.href = CONTACT_INQUIRY_PATH;
  }, [inquiry, listed, recap]);

  if (!show) return null;
  const chatText = topic ? buildChatText(topic, listed ? recap.map((line) => line.text) : []) : undefined;
  const readCount = recap.filter((line) => line.read).length;
  const allRead = listed && readCount === recap.length;
  const hasRisk = recap.some((line) => line.kind === "risk");

  return (
    <>
    {listed ? <KeyRail lines={recap} elements={elementsRef} onJump={(index) => jumpRef.current(index)} /> : null}
    <aside
      ref={recapRef}
      className="key-recap"
      data-in={recapIn || undefined}
      data-done={allRead || undefined}
      aria-labelledby={`${uid}-title`}
    >
      {listed ? (
        <>
          <div className="key-recap__head">
            <p className="key-recap__kicker">읽으면서 그은 밑줄</p>
            <h2 id={`${uid}-title`} className="key-recap__title">
              이 글의 핵심 {recap.length}가지
            </h2>
            <p className="key-recap__meter" aria-live="polite">
              <span className="key-recap__meter-bar" aria-hidden="true">
                <span style={{ width: `${(readCount / recap.length) * 100}%` }} />
              </span>
              {readCount}/{recap.length} 읽음
            </p>
          </div>
          <ol className="key-recap__list">
            {recap.map((line, i) => (
              <li key={line.text} className="key-recap__row" style={{ "--i": i } as CSSProperties}>
                <button
                  type="button"
                  className="key-recap__item"
                  data-kind={line.kind}
                  data-read={line.read || undefined}
                  onClick={() => jumpRef.current(i)}
                >
                  <span className="key-recap__num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="key-recap__text">
                    <span className="key-line key-line--static" data-kind={line.kind}>
                      {line.text}
                    </span>
                  </span>
                  <span className="key-recap__state">{line.read ? "읽음" : "그 문장으로"}</span>
                </button>
                <button
                  type="button"
                  className="key-recap__share"
                  aria-label={`${i + 1}번 문장 주소 공유`}
                  data-tip="이 문장 주소 공유"
                  onClick={() => shareRef.current(i)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M6.6 9.4a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.8.8M9.4 6.6a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.8-.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ol>
          <p className="key-recap__share-note" role="status" aria-live="polite">
            {shareNote}
          </p>
        </>
      ) : (
        <div className="key-recap__head key-recap__head--plain">
          <p className="key-recap__kicker">글을 다 읽으셨다면</p>
          <h2 id={`${uid}-title`} className="key-recap__title">
            이 글 내용으로 바로 문의하실 수 있습니다
          </h2>
        </div>
      )}
      <div className="key-recap__foot">
        <div className="key-recap__actions">
          <button type="button" className="btn-primary key-recap__send" data-cta="contact" aria-haspopup="dialog" onClick={send}>
            이 내용으로 상담 남기기
          </button>
          <AltChannelButton id="kakao" placement="conversion_actions" pageSlug="key-recap" copyText={chatText} />
          <AltChannelButton id="talk" placement="conversion_actions" pageSlug="key-recap" copyText={chatText} />
          <AltChannelButton id="phone" placement="conversion_actions" pageSlug="key-recap" />
        </div>
        <p className="key-recap__note">
          {listed ? (
            <>
              <span className="key-recap__legend" data-kind="core" aria-hidden="true" /> 금빛은 판단을 가르는 내용
              {hasRisk ? (
                <>
                  , <span className="key-recap__legend" data-kind="risk" aria-hidden="true" /> 붉은 줄은 놓치면 불이익이 있는 내용
                </>
              ) : null}
              입니다.{" "}
            </>
          ) : null}
          상담 창에는 보신 글 제목{listed ? "과 위 문장들이" : "이"} 체크된 채로 담겨, 해당하는 상황을 더 고르거나 뺄 수 있습니다. 카카오톡·네이버톡톡은
          같은 내용이 복사되니 열린 창에 붙여 넣으시면 됩니다.
          {isResolved && !isOpen ? " 전화는 평일 09:00–18:00에 받습니다." : null}
        </p>
      </div>
      <span className="key-recap__seal" aria-hidden="true">
        다 읽음
      </span>
    </aside>
    </>
  );
}
