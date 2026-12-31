export type NrLink = { href: string; label: string };

export type NrInline = string | NrLink;

/** 경험 항목 공개 기준 — UNVERIFIED는 스펙에 넣지 않는다. */
export type NrEvidenceStatus = "VERIFIED_HANDLED" | "VERIFIED_CONSULTED" | "EXAMPLE";

export type NrBlock =
  | { kind: "p"; parts: readonly NrInline[] }
  | { kind: "list"; items: readonly (readonly NrInline[])[]; ordered?: boolean }
  | { kind: "table";
      /** 휴대폰에서 옆으로 미는 대신 행별로 쌓아 모든 칸을 보인다(.table-stack) */
      stack?: boolean; caption: string; head: readonly string[]; rows: readonly (readonly string[])[] }
  | {
      kind: "cards";
      items: readonly { title: string; body: string; link?: NrLink }[];
    }
  | {
      kind: "records";
      items: readonly {
        status: NrEvidenceStatus;
        title: string;
        body: string;
        link: NrLink;
      }[];
    }
  /** 사무소가 직접 찍은 업무 서류 사진과 설명 — 사진에 실제로 보이는 것만 적는다 */
  | {
      kind: "evidence";
      items: readonly { src: string; alt: string; width: number; height: number; title: string; body: string }[];
    }
  /** 네이버 방문자 후기 인용 — public/data/naver-place-reviews.json의 원문을 고치지 않고 옮긴다(tests/inheritance-owner-pages.spec.mjs가 대조) */
  | { kind: "quotes"; items: readonly { id: string; text: string }[] };

export type NrSection = {
  id: string;
  title: string;
  blocks: readonly NrBlock[];
};

export type NrImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
};

export type NaverRecoverySpec = {
  slug: string;
  path: string;
  eyebrow: string;
  /** H1 바로 아래 첫 답변 (first700 대상) */
  lead: readonly string[];
  keyPoints?: { title: string; items: readonly string[] };
  facts?: readonly { label: string; value: string }[];
  /** 있으면 제목 → 한 문장 답 → 담당자·후기·연락 → 이 서류 사진 줄 → 대표 사진 순서로 첫 화면을 그린다(InheritanceFirstScreen) */
  firstScreen?: { documents: readonly { src: string; label: string; width: number; height: number }[] };
  image: NrImage;
  ogImage: NrImage;
  sections: readonly NrSection[];
  /** 본문에 실제 업무 서류·사례가 이미 있으면 공용 업무 사진 카드·사례·진행 순서 블록을 덧붙이지 않는다 */
  ownEvidence?: boolean;
  faqs: readonly { question: string; answer: string }[];
  cta: { title: string; body: string; href: string; label: string };
  /** 본문 첫 상담 안내(사진 아래). 없으면 기본 문구, field는 문의 폼 상담 분야 기본값 */
  earlyCta?: { message: string; field?: string };
  /** 하단 전국·원격 안내 — 모든 업무가 원격으로 끝난다고 쓰지 않는다 */
  remoteNote: string;
  reviewNote: string;
  dateModified: string;
};
