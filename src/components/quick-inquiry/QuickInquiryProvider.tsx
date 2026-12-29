"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ConsultSituationId } from "@/lib/consult-wizard/catalog";
import {
  isConsultSituationId,
  suggestSituationsFromPath,
} from "@/lib/consult-wizard/catalog";
import { getConsultEmpathy } from "@/lib/consultation-empathy";
import { trackEvent } from "@/lib/admin-ops/beacon";
import { trackCtaEvent } from "@/lib/admin-ops/track-client";
import { trackConsultEvent } from "@/lib/consult-wizard/analytics";
import { CONTACT_INQUIRY_PATH } from "@/lib/consultation-inquiry";
import { pageTopic, readPageHeading } from "@/lib/consult-wizard/page-topic";
import { readMySituations } from "@/lib/my-situation/memory";
import type { MySituationId } from "@/lib/my-situation/options";
import { inquirySituations, readPageSituations } from "@/lib/my-situation/page";
import { isAdminPath } from "@/components/layout/PublicOnly";

export type QuickInquiryOpenOptions = {
  pageTitle?: string;
  pageUrl?: string;
  source?: "floating" | "mobile" | "inline" | "landing" | "cta" | "other";
  /** 페이지 맥락으로 미리 선택할 상황 (변경 가능) */
  presetSituationIds?: ConsultSituationId[];
  /** 계산·자가진단 등에서 가져온 한 줄 메모 */
  note?: string;
  /** 본문 "내 서류 체크"에서 표시한 결과(있는 서류·아직 없는 서류) — 고객에게도 상담 창에 보인다 */
  checklist?: string;
  /** 글 끝 카드의 핵심 문장 — 상담 창 맨 위에 체크된 채로 보이고 한 문장씩 뺄 수 있다 */
  highlights?: string[];
};

type QuickInquiryContextValue = {
  open: boolean;
  pageTitle: string;
  pageUrl: string;
  source: QuickInquiryOpenOptions["source"];
  presetSituationIds: ConsultSituationId[];
  note: string;
  checklist: string;
  highlights: string[];
  /** 보고 있던 글 제목 — 업무 글이 아닌 화면에서는 빈 값 */
  topic: string;
  /** 이 글에 나온 '내 상황' 항목과 그중 이미 고른 것 — 창을 열 때 읽는다 */
  mySituation: InquirySituations;
  openInquiry: (options?: QuickInquiryOpenOptions) => void;
  closeInquiry: () => void;
};

type InquirySituations = { options: MySituationId[]; selected: MySituationId[] };

const NO_SITUATIONS: InquirySituations = { options: [], selected: [] };

const QuickInquiryContext = createContext<QuickInquiryContextValue | null>(null);

function resolvePageMeta(options?: QuickInquiryOpenOptions) {
  if (typeof window === "undefined") {
    return {
      pageTitle: options?.pageTitle ?? "",
      pageUrl: options?.pageUrl ?? "",
      path: "",
    };
  }

  let pageUrl = options?.pageUrl?.trim() || window.location.href;
  if (pageUrl.startsWith("/")) {
    pageUrl = `${window.location.origin}${pageUrl}`;
  }

  let path = "";
  try {
    path = new URL(pageUrl).pathname;
  } catch {
    path = window.location.pathname;
  }

  return {
    pageTitle: options?.pageTitle?.trim() || document.title || "",
    pageUrl,
    path,
  };
}

export function QuickInquiryProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pageTitle, setPageTitle] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [source, setSource] =
    useState<QuickInquiryOpenOptions["source"]>("other");
  const [presetSituationIds, setPresetSituationIds] = useState<
    ConsultSituationId[]
  >([]);
  const [note, setNote] = useState("");
  const [checklist, setChecklist] = useState("");
  const [highlights, setHighlights] = useState<string[]>([]);
  const [topic, setTopic] = useState("");
  const [mySituation, setMySituation] = useState<InquirySituations>(NO_SITUATIONS);

  const openInquiry = useCallback((options?: QuickInquiryOpenOptions) => {
    const meta = resolvePageMeta(options);
    // 지금 화면의 글일 때만 큰제목을 읽는다(다른 주소를 넘긴 문의는 넘겨받은 제목을 쓴다)
    const heading = meta.path === window.location.pathname ? readPageHeading() : options?.pageTitle ?? "";
    const presets =
      options?.presetSituationIds?.length
        ? options.presetSituationIds
        : suggestSituationsFromPath(meta.path, heading);

    setPageTitle(meta.pageTitle);
    setPageUrl(meta.pageUrl);
    setSource(options?.source ?? "other");
    setPresetSituationIds(presets);
    setNote(options?.note?.trim() ?? "");
    setChecklist(options?.checklist?.trim() ?? "");
    setHighlights(options?.highlights ?? []);
    setTopic(pageTopic(meta.path, heading));
    setMySituation(inquirySituations(readPageSituations(meta.path), readMySituations()));
    setOpen(true);

    trackConsultEvent({
      event: "consult_start",
      source: options?.source ?? "other",
      pagePath: meta.path,
      situationIds: presets,
    });
    void trackEvent({
      type: "consultation_start",
      path: meta.path || "/",
      meta: {
        source: options?.source ?? "other",
        dest: "#inquiry",
        kind: "contact",
        intent: getConsultEmpathy(meta.path).intent,
      },
    });
  }, []);

  const closeInquiry = useCallback(() => {
    setOpen(false);
  }, []);

  // 본문의 '/contact/inquiry?field=…' 링크는 신청서 페이지로 떠나는 대신 이 자리에서 상담 창을 연다.
  // 링크(href)는 HTML에 그대로 남겨 검색·내부 링크 구조는 바뀌지 않고, 새 탭·수정키 클릭은 원래대로 이동한다.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      // 상담 창 안의 '신청서로 자세히 작성'은 신청서 페이지로 실제로 넘어간다(가로채면 창이 처음부터 다시 열려 고른 내용이 사라진다)
      if (anchor.closest(".consult-wizard")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname !== CONTACT_INQUIRY_PATH) return;
      // 신청서 페이지 자체·관리자 화면(상담 창을 그리지 않음)에서는 원래대로 이동
      if (window.location.pathname === CONTACT_INQUIRY_PATH || isAdminPath(window.location.pathname)) return;

      event.preventDefault();
      event.stopPropagation();

      const field = url.searchParams.get("field") ?? "";
      const presets = isConsultSituationId(field) ? [field] : undefined;
      const region = url.searchParams.get("region");
      const cost = url.searchParams.get("cost");
      const note = [
        url.searchParams.get("intent"),
        region ? `지역 ${region}` : "",
        cost === "1" || cost === "true" ? "비용 안내 요청" : "",
      ]
        .filter(Boolean)
        .join(" · ");

      trackCtaEvent("contact", window.location.pathname, anchor.getAttribute("href") ?? CONTACT_INQUIRY_PATH);
      openInquiry({ source: "cta", presetSituationIds: presets, note });
    };
    // 캡처 단계 — Next Link의 이동 처리보다 먼저 가로챈다
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [openInquiry]);

  const value = useMemo(
    () => ({
      open,
      pageTitle,
      pageUrl,
      source,
      presetSituationIds,
      note,
      checklist,
      highlights,
      topic,
      mySituation,
      openInquiry,
      closeInquiry,
    }),
    [
      open,
      pageTitle,
      pageUrl,
      source,
      presetSituationIds,
      note,
      checklist,
      highlights,
      topic,
      mySituation,
      openInquiry,
      closeInquiry,
    ],
  );

  return (
    <QuickInquiryContext.Provider value={value}>
      {children}
    </QuickInquiryContext.Provider>
  );
}

export function useQuickInquiry() {
  const ctx = useContext(QuickInquiryContext);
  if (!ctx) {
    throw new Error("useQuickInquiry must be used within QuickInquiryProvider");
  }
  return ctx;
}

export function useOptionalQuickInquiry() {
  return useContext(QuickInquiryContext);
}
