"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  CASE_FILE_CONFIGS,
  OUTSIDE_BUSAN,
  resolvePlace,
  type CaseFileKind,
  type CaseFilePlaceMode,
} from "@/lib/case-file/kinds";
import { readCaseFileStore, subscribeCaseFileStore, type CaseFileAnswers } from "@/lib/case-file/memory";
import { computeCaseFileRows, type CaseFileRow } from "@/lib/case-file/rows";
import { revealInPanel } from "@/lib/readability/body-dom";
import { createPeekCard } from "@/lib/ux/peek-card";
import {
  dateToYmd,
  daysFromToday,
  readSituationMemory,
  subscribeSituationMemory,
  ymdToDate,
} from "@/lib/situation-memory";

/**
 * 내 상황으로 읽기 — 이 페이지 위 '내 사건 정리표'에 답을 남긴 분에게 본문을 그분 기준으로 보여 준다.
 *
 * - 본문의 기한 문장("3개월 안에", "잔금일부터 60일")에서 그 말을 금빛 형광펜으로 칠하고, 그 문단 끝에
 *   "내 기준 2027.03.01 · D-69" 칩을 붙인다. 접수처 이름(예: 동부지원 등기과)도 칠하고 처음 나온 문단에 칩을 붙인다.
 * - 형광펜은 CSS Custom Highlight API(::highlight) — 서버 HTML 글자는 한 글자도 바꾸지 않는다(검색·AI 요약이 보는 글 그대로).
 *   칩만 문단 끝에 덧붙인다(LawRefEnhancer와 같은 방식). 칩을 누르면 위의 정리표로 돌아간다.
 * - 정리표가 있는 페이지(data-case-file)에서, 이 기기에 저장된 답이 있을 때만 켠다. 답을 고치거나 지우면 바로 다시 그린다.
 * - 날짜는 정리표가 계산해 저장한 줄(rows)을 그대로 쓴다 — 계산을 두 번 하지 않아 정리표와 어긋나지 않는다.
 *
 * 아직 답이 없는 분(미리보기, 2026-12-25): 같은 기한 말("3개월")을 작은 단추로 감싸, 올리거나 누르면
 * "돌아가신 날을 오늘로 두면 2027.03.25까지 · D-90" 카드가 뜬다. 카드의 "내 날짜로 계산하기"는 위 정리표 날짜 칸으로 데려간다.
 * 오늘 날짜로 정리표와 같은 함수(computeCaseFileRows)를 돌려 셈한다. 답을 남기면 미리보기를 걷고 위의 '내 기준' 표시로 바뀐다.
 */

type Rule = {
  /** 정리표 기한 줄 이름 */
  row: RegExp;
  /** 칠할 말 */
  phrase: RegExp;
  /** 그 문단이 이 업무 기한 이야기인지(다른 '3개월'을 칠하지 않게) */
  context: RegExp;
  /** 미리보기 카드 제목 — 계산기 줄 이름 대신 고객 말로(계산기 메모는 카드에 그대로 내보내지 않는다) */
  title: string;
  /** 미리보기 카드 바닥 안내 — 날짜가 어떤 기준으로 나왔는지 */
  foot: string;
};

/** 휴일 안내: 계산기는 토·일만 반영한다(설·추석·대체공휴일 데이터 없음) — 카드에도 그대로 말해 준다 */
const WEEKEND_FOOT = "토요일·일요일은 반영했고, 설·추석 같은 그 밖의 공휴일은 따로 확인해야 합니다.";

/** 미리보기 카드 첫 줄 — 날짜 질문을 '오늘'로 두었다는 말(질문 이름을 그대로 쓰면 "돌아가신 날을 오늘로 두면"처럼 무겁다) */
const PREVIEW_IF: Record<CaseFileKind, string> = {
  inherit: "오늘을 사망일로 보면",
  renounce: "오늘 상속 사실을 알았다면",
  officer: "오늘 임원이 바뀌었다면",
  headOffice: "오늘 본점을 옮겼다면",
  sale: "오늘이 잔금일이라면",
  lease: "오늘이 계약 만료일이라면",
};

const RULES: Partial<Record<CaseFileKind, Rule[]>> = {
  inherit: [
    {
      row: /상속포기·한정승인/,
      phrase: /3개월|석 달/,
      context: /포기|한정승인|안 날/,
      title: "상속포기·한정승인 신고 마감",
      foot: "사망 사실을 사망일에 알았다고 보고 셈한 날짜입니다. 알게 된 날이 다르면 달라집니다.",
    },
    {
      row: /취득세/,
      phrase: /6개월/,
      context: /취득세|상속개시|말일/,
      title: "상속 취득세 신고·납부 마감",
      foot: "사망한 달의 말일부터 6개월째 되는 날입니다(해외 거주 상속인이 있으면 9개월).",
    },
  ],
  renounce: [
    {
      row: /신고 기간 만료/,
      phrase: /3개월|석 달/,
      context: /포기|한정승인|숙려|안 날/,
      title: "상속포기·한정승인 신고 마감",
      foot: `상속이 시작된 것을 안 날부터 3개월입니다. ${WEEKEND_FOOT}`,
    },
  ],
  officer: [
    {
      row: /등기 신청 참고 기한/,
      phrase: /2주(?:일)?|14일/,
      context: /등기|변경|취임|중임|사임|퇴임/,
      title: "임원변경 등기 신청 마감(참고)",
      foot: "임원이 바뀐 날부터 2주로 셈한 참고 날짜입니다. 실제 기산일은 결의·취임 사정에 따라 달라집니다.",
    },
  ],
  headOffice: [
    {
      row: /등기 신청 참고 기한/,
      phrase: /2주(?:일)?|3주(?:일)?|14일|21일/,
      context: /본점|이전|등기/,
      title: "본점이전 등기 신청 마감(참고)",
      foot: "본점을 옮긴 날부터 2주로 셈한 참고 날짜입니다. 실제 기한은 옮기는 곳과 사정에 따라 달라집니다.",
    },
  ],
  sale: [
    {
      row: /소유권이전등기|취득세/,
      phrase: /60일/,
      context: /잔금|취득세|등기/,
      title: "취득세 신고·소유권이전등기 신청 마감",
      foot: "잔금일부터 60일로 셈한 날짜입니다. 마지막 날이 주말이면 다음 월요일로 봅니다.",
    },
  ],
  lease: [
    {
      row: /계약 만료일/,
      phrase: /계약 만료일|만료일/,
      context: /보증금|전세|임대차|만료/,
      title: "계약 만료일",
      foot: "입력한 날짜가 그대로 만료일입니다.",
    },
  ],
};

/** 칩·형광펜을 붙이지 않는 곳: 정리표·가계도 자신, 누르는 요소, 머리글(첫 화면 요약은 허용)·바닥글·목차, 사진 글씨, 직접 꾸민 부품 */
const SKIP =
  "a, button, label, summary, form, nav, header:not(.readability-hero), footer, aside, dialog, figure, [popover], thead, .case-file, .heir-tree, .doc-check, .inline-deadline, .consult-wizard, .credential, .registry-map, .registry-change, .privacy-path, .law-ref, .my-case-chip, [data-no-law-ref]";

const BLOCKS = "p, li, dd, td, .faq-accordion__body";
const MAX_CHIPS = 4;
/** 미리보기 단추 — 기한마다 처음 한 곳, 페이지에 둘까지 */
const MAX_PREVIEWS = 2;
const MAX_PLACE_MARKS = 3;
const HIGHLIGHT = "daom-mine";

function dotDate(ymd: string): string {
  return ymd.replaceAll("-", ".");
}

function ddayText(ymd: string): string {
  const days = daysFromToday(ymdToDate(ymd));
  if (days === 0) return "오늘";
  return days > 0 ? `D-${days}` : `${-days}일 지남`;
}

/** 본문의 일반 표현("관할 등기소")을 이분의 접수처로 읽어 줄 때 찾는 말 */
const GENERIC_PLACE: Record<CaseFilePlaceMode, RegExp> = {
  registry: /관할 등기소|소재지 등기소|관할 등기과/,
  familyCourt: /관할 가정법원|가정법원/,
  corpRegistry: /본점 소재지 (?:관할 )?등기소|관할 등기소/,
  leaseCourt: /관할 (?:지방)?법원/,
};

/** 칩에 넣는 짧은 이름: "부산지방법원 동부지원 등기과" → "동부지원 등기과" */
function shortPlace(name: string): string {
  return name.replace(/^부산지방법원\s+/, "");
}

/** 접수처 이름을 본문에서 찾을 때 쓰는 말들(긴 것부터) */
function placeTerms(name: string): string[] {
  const terms = new Set<string>([name]);
  const short = name.replace(/^부산지방법원\s+/, "");
  if (short !== name) terms.add(short);
  const court = short.replace(/\s*등기과$/, "");
  if (court !== short && court.length >= 4) terms.add(court);
  return [...terms].filter((term) => term.length >= 3).sort((a, b) => b.length - a.length);
}

/** 위 고정 메뉴 높이(px) — --header-height는 브라우저에 따라 "64px"나 "4rem"으로 읽힌다 */
function headerOffset(): number {
  const html = document.documentElement;
  const raw = getComputedStyle(html).getPropertyValue("--header-height").trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return 64;
  return raw.endsWith("rem") ? value * (Number.parseFloat(getComputedStyle(html).fontSize) || 16) : value;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 블록 안 글자 노드에서 처음 맞는 말의 Range */
function findRange(block: HTMLElement, pattern: RegExp): Range | null {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (node.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const flags = pattern.flags.replace("g", "");
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const match = new RegExp(pattern.source, flags).exec(node.nodeValue ?? "");
    if (!match) continue;
    const range = document.createRange();
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    return range;
  }
  return null;
}

function bodyBlocks(root: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(BLOCKS)) {
    if (el.closest(SKIP)) continue;
    if (el.querySelector("p, li, ul, ol, table")) continue;
    if (el.offsetParent === null && !el.closest("details")) continue;
    const text = el.textContent ?? "";
    let linkChars = 0;
    el.querySelectorAll("a").forEach((anchor) => {
      linkChars += anchor.textContent?.length ?? 0;
    });
    if (linkChars > text.length * 0.5) continue;
    out.push(el);
  }
  // 닫힌 펼침(FAQ 답 등) 안 문단은 뒤로 — 칩 자리는 바로 보이는 본문에 먼저 준다. 펼치면 그때 칠해진다.
  const folded = (el: HTMLElement) => Boolean(el.closest("details:not([open])"));
  return [...out.filter((el) => !folded(el)), ...out.filter(folded)];
}

type Preview = { row: CaseFileRow; ifToday: string; title: string; foot: string };

function makeChip(kicker: string, main: string, tail: string | null, title: string): HTMLButtonElement {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "my-case-chip";
  chip.setAttribute("aria-label", `${title} — 위의 내 사건 정리표 보기`);
  chip.innerHTML = '<span class="my-case-chip__mark" aria-hidden="true"></span>';
  const k = document.createElement("span");
  k.className = "my-case-chip__kicker";
  k.textContent = kicker;
  const m = document.createElement("span");
  m.className = "my-case-chip__main";
  m.textContent = main;
  chip.append(k, m);
  if (tail) {
    const t = document.createElement("span");
    t.className = "my-case-chip__tail";
    if (tail.endsWith("지남")) t.dataset.past = "";
    t.textContent = tail;
    chip.append(t);
  }
  return chip;
}

function answersFor(kind: CaseFileKind): CaseFileAnswers | null {
  const saved = readCaseFileStore()?.files[kind];
  if (saved && (saved.rows?.length || saved.place)) return saved;
  const config = CASE_FILE_CONFIGS[kind];
  const home = readSituationMemory();
  if (config.shareDateWithHome && home?.id === config.situationId && home.rows?.length) {
    return { date: home.input, rows: home.rows };
  }
  return null;
}

export function MyCaseReading() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.getElementById("main-content");
    const registry = typeof CSS !== "undefined" && "highlights" in CSS ? CSS.highlights : null;
    if (!root) return;
    let observer: IntersectionObserver | null = null;
    let timers: number[] = [];
    let generation = 0;
    let previews: Preview[] = [];
    const steps = [`${HIGHLIGHT}-1`, `${HIGHLIGHT}-2`, HIGHLIGHT];

    const peek = createPeekCard({
      root,
      trigger: "button.due-peek",
      id: "due-peek-card",
      className: "term-peek-card due-peek-card",
      build: (el) => {
        el.innerHTML =
          '<span class="term-peek-card__kicker">오늘 기준으로 세어 보면</span><span class="due-peek-card__base"></span><strong class="due-peek-card__date"><span class="due-peek-card__ymd"></span><span class="due-peek-card__dday"></span></strong><span class="due-peek-card__row"></span><span class="due-peek-card__foot"></span><button type="button" class="due-peek-card__go">내 날짜로 계산하기</button>';
      },
      fill: (button, el) => {
        const item = previews[Number(button.dataset.preview)];
        if (!item) return false;
        (el.querySelector(".due-peek-card__base") as HTMLElement).textContent = item.ifToday;
        (el.querySelector(".due-peek-card__ymd") as HTMLElement).textContent = `${dotDate(item.row.date)}까지`;
        (el.querySelector(".due-peek-card__dday") as HTMLElement).textContent = ddayText(item.row.date);
        (el.querySelector(".due-peek-card__row") as HTMLElement).textContent = item.title;
        (el.querySelector(".due-peek-card__foot") as HTMLElement).textContent = item.foot;
        return true;
      },
    });

    const clear = () => {
      generation += 1;
      peek.close();
      previews = [];
      root.querySelectorAll<HTMLButtonElement>("button.due-peek").forEach((button) => {
        const parent = button.parentNode;
        button.replaceWith(...button.childNodes);
        parent?.normalize();
      });
      observer?.disconnect();
      observer = null;
      timers.forEach((timer) => window.clearTimeout(timer));
      timers = [];
      root.querySelectorAll(".my-case-chip").forEach((node) => node.remove());
      steps.forEach((name) => registry?.delete(name));
    };

    /** 답이 없는 분: 오늘을 기준일로 셈한 날짜를 기한 말 위 카드로 보여 준다 */
    const preview = async (kind: CaseFileKind, token: number) => {
      const config = CASE_FILE_CONFIGS[kind];
      const today = dateToYmd(new Date());
      const { rows } = await computeCaseFileRows(config, today).catch(() => ({ rows: undefined }));
      if (token !== generation || !rows?.length) return;
      const blocks = bodyBlocks(root);
      for (const rule of RULES[kind] ?? []) {
        if (previews.length >= MAX_PREVIEWS) break;
        const row = rows.find((item) => rule.row.test(item.label));
        // 기준일과 같은 날인 줄(전세 '계약 만료일')은 셈할 것이 없다
        if (!row || row.date === today) continue;
        for (const block of blocks) {
          const text = block.textContent ?? "";
          if (!rule.phrase.test(text) || !rule.context.test(text)) continue;
          const range = findRange(block, rule.phrase);
          if (!range) continue;
          const button = document.createElement("button");
          button.type = "button";
          button.className = "due-peek";
          button.dataset.preview = String(previews.length);
          button.setAttribute("aria-expanded", "false");
          button.setAttribute("aria-controls", "due-peek-card");
          try {
            range.surroundContents(button);
          } catch {
            continue;
          }
          button.setAttribute("aria-label", `${button.textContent ?? ""} — 오늘 기준 날짜 보기`);
          previews.push({ row, ifToday: PREVIEW_IF[kind], title: rule.title, foot: rule.foot });
          break;
        }
      }
    };

    const run = () => {
      clear();
      const card = root.querySelector<HTMLElement>("[data-case-file]");
      const kind = card?.dataset.caseFile as CaseFileKind | undefined;
      if (!kind || !CASE_FILE_CONFIGS[kind]) return;
      const answers = answersFor(kind);
      if (!answers) {
        void preview(kind, generation);
        return;
      }
      const blocks = bodyBlocks(root);
      const marks: { block: HTMLElement; range: Range; chip: HTMLButtonElement | null }[] = [];
      const chipCount = () => marks.filter((mark) => mark.chip).length;

      // 기한 문장
      for (const rule of RULES[kind] ?? []) {
        const row = answers.rows?.find((item) => rule.row.test(item.label));
        if (!row) continue;
        let used = 0;
        for (const block of blocks) {
          if (used >= 3) break;
          if (marks.some((mark) => mark.block === block)) continue;
          const text = block.textContent ?? "";
          if (!rule.phrase.test(text) || !rule.context.test(text)) continue;
          const range = findRange(block, rule.phrase);
          if (!range) continue;
          // 칩은 기한마다 한 번(처음 나온 곳) — 같은 날짜 칩이 줄줄이 붙지 않게, 그다음 문단은 형광펜만
          const chip =
            used === 0 && chipCount() < MAX_CHIPS
              ? makeChip("내 기준", dotDate(row.date), ddayText(row.date), `${row.label} ${dotDate(row.date)}`)
              : null;
          marks.push({ block, range, chip });
          used += 1;
        }
      }

      // 접수처: 이분의 접수처 이름(동부지원 등기과)이 나오면 칠하고, 일반 표현(관할 등기소)이 나오면 칠한 뒤 칩에 이름을 적는다
      if (answers.place && answers.place !== OUTSIDE_BUSAN) {
        const mode = CASE_FILE_CONFIGS[kind].place.mode;
        const place = resolvePlace(mode, answers.place);
        const named = placeTerms(place.name);
        const own = named.length ? new RegExp(named.map(escapeRegExp).join("|")) : null;
        const generic = GENERIC_PLACE[mode];
        const short = shortPlace(place.name);
        let placed = 0;
        let chipped = false;
        for (const block of blocks) {
          if (placed >= MAX_PLACE_MARKS) break;
          const text = block.textContent ?? "";
          const pattern = own?.test(text) ? own : generic.test(text) ? generic : null;
          if (!pattern) continue;
          const range = findRange(block, pattern);
          if (!range) continue;
          placed += 1;
          // 접수처 칩은 한 번만 — 기한 칩이 이미 붙은 문단이면 형광펜만
          const free = !marks.some((mark) => mark.block === block && mark.chip);
          let chip: HTMLButtonElement | null = null;
          if (!chipped && free && chipCount() <= MAX_CHIPS) {
            const saysName = pattern === own;
            chip = makeChip(`${answers.place} 기준`, saysName ? "내 접수처" : short, null, `${answers.place} 기준 접수처 ${place.name}`);
            chipped = true;
          }
          marks.push({ block, range, chip });
        }
      }
      if (!marks.length) return;

      for (const mark of marks) {
        if (mark.chip) mark.block.append(mark.chip);
      }

      // 화면에 들어올 때 형광펜이 세 번에 걸쳐 짙어진다(::highlight는 전환 효과가 없어 단계로 칠한다)
      const highlights = registry
        ? steps.map((name, index) => {
            const highlight = new Highlight();
            highlight.priority = index;
            registry.set(name, highlight);
            return highlight;
          })
        : [];
      const reveal = (block: Element) => {
        marks
          .filter((mark) => mark.block === block)
          .forEach((mark) => {
            mark.chip?.classList.add("is-in");
            if (!highlights.length) return;
            highlights.forEach((highlight, index) => {
              timers.push(
                window.setTimeout(() => {
                  // 앞 단계는 지워 겹쳐 진해지지 않게
                  highlights.forEach((other, i) => i !== index && other.delete(mark.range));
                  highlight.add(mark.range);
                }, 120 + index * 110),
              );
            });
          });
      };

      if (typeof IntersectionObserver === "undefined") {
        marks.forEach((mark) => reveal(mark.block));
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            reveal(entry.target);
            observer?.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -15% 0px" },
      );
      new Set(marks.map((mark) => mark.block)).forEach((block) => observer?.observe(block));
    };

    // 미리보기 카드의 "내 날짜로 계산하기" — 정리표 날짜 칸으로 가서 초점을 둔다
    const onGo = (event: MouseEvent) => {
      if (!(event.target as Element | null)?.closest(".due-peek-card__go")) return;
      peek.close();
      const card = root.querySelector<HTMLElement>("[data-case-file]");
      if (!card) return;
      const input = card.querySelector<HTMLInputElement>('input[type="date"]');
      const target = input && input.offsetParent !== null ? input : card;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      revealInPanel(target);
      target.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
      if (target === input) input.focus({ preventScroll: true });
      const paper = card.querySelector<HTMLElement>(".case-file__paper");
      paper?.classList.remove("is-called");
      void paper?.offsetWidth;
      paper?.classList.add("is-called");
      timers.push(window.setTimeout(() => paper?.classList.remove("is-called"), 1900));
    };

    // 칩을 누르면 위의 정리표로
    const onClick = (event: MouseEvent) => {
      const chip = (event.target as Element | null)?.closest(".my-case-chip");
      if (!chip) return;
      const card = root.querySelector<HTMLElement>("[data-case-file]");
      if (!card) return;
      // 날짜가 적힌 정리표 종이로 — 위 고정 메뉴 높이만큼 띄우고, 도착하면 종이 테두리가 잠깐 금빛으로 비친다
      const paper = card.querySelector<HTMLElement>(".case-file__paper") ?? card;
      const top = paper.getBoundingClientRect().top + window.scrollY - headerOffset() - 16;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "instant" : "smooth" });
      paper.classList.remove("is-called");
      void paper.offsetWidth;
      paper.classList.add("is-called");
      window.setTimeout(() => paper.classList.remove("is-called"), 1900);
    };

    const timer = window.setTimeout(run, 650);
    const unsubscribeFile = subscribeCaseFileStore(run);
    const unsubscribeHome = subscribeSituationMemory(run);
    root.addEventListener("click", onClick);
    document.addEventListener("click", onGo);
    return () => {
      window.clearTimeout(timer);
      unsubscribeFile();
      unsubscribeHome();
      root.removeEventListener("click", onClick);
      document.removeEventListener("click", onGo);
      clear();
      peek.destroy();
    };
  }, [pathname]);

  return null;
}
