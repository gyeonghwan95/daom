import { BUSAN_FAMILY_COURT, BUSAN_REGISTRY_OFFICES, type BusanRegistryOfficeId } from "@/lib/geo/busan-registry";
import type { ConsultSituationId } from "@/lib/consult-wizard/catalog";
import type { InlineDeadlineCalculator } from "@/lib/tools/page-tool-callout";

/**
 * 업무 페이지 첫 화면 '내 사건 정리표'(2026-12-22) — 업무마다 질문 세 개와, 답에 따라 채워지는 칸.
 *
 * - 기한: 계산기 페이지·홈 첫 장면과 같은 함수(runToolCalculator)·같은 입력 이름. 매매만 잔금일 60일(saleDeadline).
 * - 접수처: 관할은 src/lib/geo/busan-registry.ts(공식 기준) 하나만 쓴다. 임차권등기명령 신청 법원만 여기서 정한다.
 * - 서류·할 일: 일반적인 경우의 목록. 회사 형태·정관·가족 관계에 따라 달라진다고 화면에 적는다(판단이 아니라 안내).
 * 이 파일은 브라우저 번들에 들어간다 — 정규식·함수가 있어 서버에서 props로 넘기지 않고 kind 이름만 넘긴다.
 */

export type CaseFileKind = "inherit" | "renounce" | "officer" | "headOffice" | "lease" | "sale";

export type CaseFileDateQuestion =
  | {
      kind: "calculator";
      calculatorType: InlineDeadlineCalculator;
      field: "deathDate" | "knownDate" | "changeDate" | "moveDate" | "leaseEndDate";
      /** 계산기가 더 받는 고정 입력 */
      extra?: Record<string, string>;
      label: string;
      question: string;
      allowFuture: boolean;
      /** 정리표에 남길 줄(계산기 timeline 라벨) */
      rows: RegExp;
    }
  | { kind: "sale"; label: string; question: string };

export type CaseFileChoice = {
  id: string;
  label: string;
  /** 고르면 정리표 '준비' 칸에 들어갈 줄 */
  lines: string[];
  /** 정리표 칸 머리에 크게 쓰는 한 줄(예: 서명할 사람 3명) */
  headline: string;
};

export type CaseFilePlaceMode = "registry" | "familyCourt" | "corpRegistry" | "leaseCourt";

export type CaseFileConfig = {
  kind: CaseFileKind;
  service: string;
  /** 홈 상황 선택판(HERO_SITUATIONS) id — 같은 기기 기록을 이어 쓴다 */
  situationId: "inherit" | "property" | "company" | "lease";
  /** 홈 상황 선택판과 같은 계산이면 날짜·기한 줄까지 함께 저장한다(아니면 상황 id만) */
  shareDateWithHome: boolean;
  preset: ConsultSituationId;
  date: CaseFileDateQuestion;
  place: { mode: CaseFilePlaceMode; question: string; label: string };
  third: { question: string; label: string; choices: CaseFileChoice[]; note?: string };
  calculator: { href: string; label: string };
};

/** 질문 칩 순서 — 사무소가 있는 동부산부터 */
export const BUSAN_DISTRICTS = [
  "해운대구",
  "수영구",
  "남구",
  "동래구",
  "연제구",
  "부산진구",
  "금정구",
  "기장군",
  "북구",
  "사상구",
  "사하구",
  "강서구",
  "동구",
  "중구",
  "서구",
  "영도구",
] as const;

export const OUTSIDE_BUSAN = "부산 밖";

const OFFICE_BY_DISTRICT: Record<string, BusanRegistryOfficeId> = Object.fromEntries(
  Object.values(BUSAN_REGISTRY_OFFICES).flatMap((office) => office.districts.map((district) => [district, office.id])),
);

/**
 * 임차권등기명령은 임차주택 소재지를 관할하는 지방법원·지원에 신청한다(주택임대차보호법 제3조의3 제1항).
 * 부산지방법원 동부지원: 해운대구·남구·수영구·기장군 / 서부지원: 서구·북구·사상구·사하구·강서구 / 나머지는 본원.
 */
const LEASE_COURT_BY_DISTRICT: Record<string, "main" | "dongbu" | "seobu"> = {
  해운대구: "dongbu",
  남구: "dongbu",
  수영구: "dongbu",
  기장군: "dongbu",
  서구: "seobu",
  북구: "seobu",
  사상구: "seobu",
  사하구: "seobu",
  강서구: "seobu",
};

export type CaseFilePlace = {
  name: string;
  address?: string;
  /** 정리표에 덧붙이는 짧은 설명 */
  note: string;
  /** 서버가 넘긴 사진 지도의 키(등기소 id) — 없으면 사진 대신 기관 카드 */
  photoKey?: BusanRegistryOfficeId;
  /** 취득세 신고처(구청) */
  taxOffice?: string;
};

export function resolvePlace(mode: CaseFilePlaceMode, district: string): CaseFilePlace {
  const outside = district === OUTSIDE_BUSAN;
  switch (mode) {
    case "registry": {
      if (outside) {
        return {
          name: "부동산 소재지 관할 등기소",
          note: "부산 밖 부동산도 전자신청·우편으로 사무소에서 접수합니다.",
        };
      }
      const id = OFFICE_BY_DISTRICT[district];
      const office = id ? BUSAN_REGISTRY_OFFICES[id] : null;
      if (!office) return { name: "부동산 소재지 관할 등기소", note: "" };
      return {
        name: office.name,
        address: office.address,
        note: `${district} 부동산의 등기를 받는 곳입니다.`,
        photoKey: office.id,
        taxOffice: `${district === "기장군" ? "기장군청" : `${district}청`} 세무과(취득세 신고)`,
      };
    }
    case "familyCourt":
      return outside
        ? {
            name: "고인 마지막 주소지 관할 가정법원",
            note: "가정법원이 없는 지역은 그 지역 지방법원·지원이 받습니다.",
          }
        : {
            name: BUSAN_FAMILY_COURT.name,
            address: BUSAN_FAMILY_COURT.address,
            note: "고인 마지막 주소가 부산이면 구와 상관없이 부산가정법원 한 곳입니다.",
          };
    case "corpRegistry":
      return outside
        ? { name: "본점 소재지 관할 등기소", note: "다른 지역 법인도 전자신청으로 사무소에서 접수합니다." }
        : {
            name: BUSAN_REGISTRY_OFFICES.deunggiguk.name,
            address: BUSAN_REGISTRY_OFFICES.deunggiguk.address,
            note: "부산 법인의 상업등기는 구와 상관없이 등기국이 받습니다.",
            photoKey: "deunggiguk",
          };
    case "leaseCourt": {
      if (outside) return { name: "임차주택 소재지 관할 지방법원·지원", note: "전자소송으로 신청서를 작성해 접수합니다." };
      const court = LEASE_COURT_BY_DISTRICT[district] ?? "main";
      if (court === "dongbu") {
        return {
          name: "부산지방법원 동부지원",
          address: BUSAN_REGISTRY_OFFICES.dongbu.address,
          note: `${district} 집의 임차권등기명령을 신청하는 법원입니다.`,
          photoKey: "dongbu",
        };
      }
      if (court === "seobu") {
        return {
          name: "부산지방법원 서부지원",
          address: BUSAN_REGISTRY_OFFICES.seobu.address,
          note: `${district} 집의 임차권등기명령을 신청하는 법원입니다.`,
          photoKey: "seobu",
        };
      }
      return { name: "부산지방법원", note: `${district} 집의 임차권등기명령을 신청하는 법원입니다.` };
    }
  }
}

/** n은 1~5, 마지막 선택지는 "5명 이상" — 문구에는 숫자 대신 c("3명"·"5명 이상")를 쓴다. */
function peopleChoices(
  word: string,
  line: (n: number, c: string) => string[],
  headline: (n: number, c: string) => string,
): CaseFileChoice[] {
  return [1, 2, 3, 4, 5].map((n) => {
    const c = n === 5 ? `5${word} 이상` : `${n}${word}`;
    return { id: String(n), label: c, lines: line(n, c), headline: headline(n, c) };
  });
}

export const CASE_FILE_CONFIGS: Record<CaseFileKind, CaseFileConfig> = {
  inherit: {
    kind: "inherit",
    service: "상속등기",
    situationId: "inherit",
    shareDateWithHome: true,
    preset: "family-passed",
    date: {
      kind: "calculator",
      calculatorType: "inheritance-registration-deadline",
      field: "deathDate",
      label: "돌아가신 날",
      question: "언제 돌아가셨나요?",
      allowFuture: false,
      rows: /상속포기·한정승인 신고 기한|상속 취득세 신고·납부 기한/,
    },
    place: { mode: "registry", question: "부동산은 어느 구에 있나요?", label: "등기 접수처" },
    third: {
      question: "상속인은 몇 분인가요?",
      label: "서명할 사람",
      note: "배우자·자녀처럼 누가 상속인인지 헷갈리면 아래 가계도로 그려 보세요.",
      choices: peopleChoices(
        "명",
        (n, c) =>
          n === 1
            ? ["혼자 상속하면 분할협의서가 필요 없습니다.", "고인 서류: 기본증명서·가족관계증명서·제적등본 등"]
            : [
                `분할협의서에 ${c} 모두 인감 날인`,
                n === 5 ? "상속인 인감증명서 사람 수만큼" : `상속인 인감증명서 ${n}통`,
                "고인 서류: 기본증명서·가족관계증명서·제적등본 등",
              ],
        (n, c) => (n === 1 ? "단독 상속" : `${c}이 함께 서명`),
      ),
    },
    calculator: { href: "/tools/inheritance-registration-deadline", label: "상속 기한 계산기" },
  },
  renounce: {
    kind: "renounce",
    service: "상속포기·한정승인",
    situationId: "inherit",
    shareDateWithHome: false,
    preset: "inheritance-renunciation",
    date: {
      kind: "calculator",
      calculatorType: "inheritance-renunciation-deadline",
      field: "knownDate",
      extra: { situation: "general" },
      label: "상속을 안 날",
      question: "돌아가신 사실을 언제 아셨나요?",
      allowFuture: false,
      rows: /신고 기간 만료/,
    },
    place: { mode: "familyCourt", question: "고인의 마지막 주소는 어디였나요?", label: "신고하는 곳" },
    third: {
      question: "함께 신고할 가족은 몇 분인가요?",
      label: "신고할 사람",
      note: "포기한 몫이 다른 상속인이나 다음 순위로 넘어갈 수 있어, 누가 함께 신고할지는 상담에서 확인합니다.",
      choices: peopleChoices(
        "명",
        (n) => [
          n === 1 ? "신고하는 분의 인감증명서 1통" : `신고는 사람마다 각자 — 인감증명서 ${n === 5 ? "사람 수만큼" : `${n}통`}`,
          "고인 서류: 기본증명서·가족관계증명서·말소자 초본 등",
        ],
        (n, c) => (n === 1 ? "1명 신고" : `${c} 각자 신고`),
      ),
    },
    calculator: { href: "/tools/inheritance-renunciation-deadline", label: "3개월 기한 계산기" },
  },
  officer: {
    kind: "officer",
    service: "임원변경등기",
    situationId: "company",
    shareDateWithHome: true,
    preset: "corporate",
    date: {
      kind: "calculator",
      calculatorType: "director-change-penalty",
      field: "changeDate",
      label: "임원 변경일",
      question: "임원이 바뀐 날(취임·사임·임기만료일)은 언제인가요?",
      allowFuture: true,
      rows: /등기 신청 참고 기한/,
    },
    place: { mode: "corpRegistry", question: "법인 본점은 어디에 있나요?", label: "등기 접수처" },
    third: {
      question: "어떤 변경인가요?",
      label: "준비 서류",
      note: "회사 형태와 정관에 따라 서류가 달라질 수 있어 등기부·정관으로 다시 확인합니다.",
      choices: [
        {
          id: "join",
          label: "이사·감사 취임·중임",
          headline: "취임·중임",
          lines: ["주주총회 의사록", "취임승낙서", "새 임원 주민등록초본", "인감증명서(필요한 경우)"],
        },
        {
          id: "ceo",
          label: "대표이사 변경",
          headline: "대표이사 변경",
          lines: ["이사회(또는 주주총회) 의사록", "취임승낙서", "새 대표이사 인감증명서", "법인 인감 신고서"],
        },
        {
          id: "leave",
          label: "임원 사임",
          headline: "사임",
          lines: ["사임서", "사임하는 분의 인감증명서(또는 본인서명사실확인서)"],
        },
      ],
    },
    calculator: { href: "/tools/director-change-penalty-deadline", label: "임원변경 기한 계산기" },
  },
  headOffice: {
    kind: "headOffice",
    service: "본점이전등기",
    situationId: "company",
    shareDateWithHome: false,
    preset: "corporate",
    date: {
      kind: "calculator",
      calculatorType: "head-office-move-deadline",
      field: "moveDate",
      label: "본점 이전일",
      question: "본점을 옮긴 날은 언제인가요?",
      allowFuture: true,
      rows: /등기 신청 참고 기한/,
    },
    place: { mode: "corpRegistry", question: "지금 본점은 어디에 있나요?", label: "등기 접수처" },
    third: {
      question: "어디로 옮기나요?",
      label: "준비 서류",
      note: "정관에 적힌 본점 소재지 밖으로 옮기면 정관 변경이 함께 필요합니다.",
      choices: [
        {
          id: "inside",
          label: "같은 시·도 안",
          headline: "관할 안 이전",
          lines: ["이사회(또는 주주총회) 의사록", "새 본점 임대차계약서 등 소재지 자료", "등기는 한 곳에 한 번"],
        },
        {
          id: "outside",
          label: "다른 시·도로",
          headline: "관할 밖 이전",
          lines: [
            "옛 본점 관할 등기소에 새 본점 신청서까지 함께 제출",
            "정관 변경 주주총회 의사록",
            "새 본점 임대차계약서 등 소재지 자료",
          ],
        },
      ],
    },
    calculator: { href: "/tools/head-office-move-deadline", label: "본점이전 기한 계산기" },
  },
  lease: {
    kind: "lease",
    service: "임차권등기명령",
    situationId: "lease",
    shareDateWithHome: true,
    preset: "jeonse-deposit",
    date: {
      kind: "calculator",
      calculatorType: "jeonse-deposit-timeline",
      field: "leaseEndDate",
      label: "계약 만료일",
      question: "전세 계약은 언제 끝나나요?",
      allowFuture: true,
      rows: /독촉|계약 만료일|권리 확보/,
    },
    place: { mode: "leaseCourt", question: "집은 어느 구에 있나요?", label: "신청 법원" },
    third: {
      question: "지금 어떤 상황인가요?",
      label: "먼저 할 일",
      choices: [
        {
          id: "living",
          label: "아직 살고 있어요",
          headline: "기록부터 남기기",
          lines: ["반환 요구 문자·내용증명을 남겨 둡니다.", "전세계약서·확정일자·이체 내역을 모읍니다."],
        },
        {
          id: "moving",
          label: "곧 이사해야 해요",
          headline: "이사 전에 등기 확인",
          lines: [
            "임차권등기가 등기부에 기입된 것을 확인한 뒤 이사·전입을 옮깁니다.",
            "그래야 대항력·우선변제권이 유지됩니다(주택임대차보호법 제3조의3).",
          ],
        },
        {
          id: "moved",
          label: "이미 이사했어요",
          headline: "바로 확인 필요",
          lines: ["전입을 먼저 옮겼다면 보증금 보호 상태가 달라질 수 있습니다.", "계약서·전입 날짜를 가지고 바로 상담하세요."],
        },
      ],
    },
    calculator: { href: "/tools/jeonse-deposit-timeline", label: "보증금 대응 일정" },
  },
  sale: {
    kind: "sale",
    service: "매매 소유권이전등기",
    situationId: "property",
    shareDateWithHome: true,
    preset: "real-estate-trade",
    date: { kind: "sale", label: "잔금일", question: "잔금일은 언제인가요?" },
    place: { mode: "registry", question: "부동산은 어느 구에 있나요?", label: "등기 접수처" },
    third: {
      question: "어느 쪽이세요?",
      label: "준비 서류",
      choices: [
        {
          id: "buyer",
          label: "사는 쪽(매수인)",
          headline: "매수인 서류",
          lines: ["매매계약서·부동산거래신고필증", "주민등록등본", "취득세 신고 자료"],
        },
        {
          id: "seller",
          label: "파는 쪽(매도인)",
          headline: "매도인 서류",
          lines: ["등기권리증(등기필정보)", "매도용 인감증명서", "주민등록초본(주소 이력 포함)"],
        },
      ],
    },
    calculator: { href: "/소유권이전등기기한", label: "소유권이전등기 기한 안내" },
  },
};

const KIND_BY_CALCULATOR: Record<InlineDeadlineCalculator, CaseFileKind> = {
  "inheritance-registration-deadline": "inherit",
  "inheritance-renunciation-deadline": "renounce",
  "director-change-penalty": "officer",
  "head-office-move-deadline": "headOffice",
  "jeonse-deposit-timeline": "lease",
};

export function caseFileKindForCalculator(type: InlineDeadlineCalculator): CaseFileKind {
  return KIND_BY_CALCULATOR[type];
}
