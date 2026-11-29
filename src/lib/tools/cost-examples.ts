import type { ContentTable } from "@/lib/pageData/types";
import { runToolCalculator } from "./calculators";
import type { ToolCalculatorInput, ToolCalculatorType } from "./types";

/**
 * 비용 안내 페이지의 '금액별 예시' 표.
 * 화면 계산기와 같은 계산 함수로 서버에서 미리 만들어, 검색엔진·AI 답변이 읽을 수 있는 숫자로 남긴다.
 * 같은 표를 여러 URL에 싣지 않도록 검색어를 맡은 페이지 하나에만 둔다.
 */
export type CostExampleBlock = {
  id: string;
  title: string;
  /** 표 앞 한두 문장 — 대표 금액을 문장으로 먼저 말한다 */
  lead: string;
  tables: ContentTable[];
};

const BASIS_NOTE =
  "2026년 11월 기준 지방세법 세율과 등기신청수수료(2025년 8월 1일 시행 금액)로 계산했습니다. 국민주택채권 할인 비용과 법무사 보수는 들어 있지 않습니다.";

function totalOf(type: ToolCalculatorType, input: ToolCalculatorInput): number {
  return runToolCalculator(type, input).breakdown?.total ?? 0;
}

function itemOf(type: ToolCalculatorType, input: ToolCalculatorInput, label: string): number {
  return runToolCalculator(type, input).breakdown?.items.find((i) => i.label === label)?.amount ?? 0;
}

function rateOf(type: ToolCalculatorType, input: ToolCalculatorInput): string {
  return runToolCalculator(type, input).breakdown?.rate ?? "";
}

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

/** 1억 단위 금액을 '3억원', '2,812만 5천원'처럼 읽기 쉽게 */
function moneyLabel(n: number): string {
  const eok = Math.floor(n / 100_000_000);
  const man = Math.floor((n % 100_000_000) / 10_000);
  const rest = n % 10_000;
  const parts = [eok ? `${eok.toLocaleString("ko-KR")}억` : "", man ? `${man.toLocaleString("ko-KR")}만` : "", rest ? `${rest.toLocaleString("ko-KR")}` : ""].filter(Boolean);
  return `${parts.join(" ")}원`;
}

function saleBlock(): CostExampleBlock {
  const prices = [200, 300, 400, 500, 600, 700, 800, 900, 1_000, 1_200].map((n) => n * 1_000_000);
  const sale = (price: number, extra: ToolCalculatorInput = {}) =>
    totalOf("real-estate-sale-cost", { salePrice: String(price), ...extra });
  const five = sale(500_000_000, { smallHouse: "yes" });
  return {
    id: "cost-examples-sale",
    title: "매매가별 아파트 소유권이전 비용 예시",
    lead: `부산에서 5억원 아파트(전용 85㎡ 이하)를 사서 1주택이 되면, 취득세·지방교육세와 등기신청수수료는 약 ${won(five)}입니다. 6억원을 넘으면 세율이 1%에서 3%까지 금액에 따라 올라가고, 85㎡를 넘으면 농어촌특별세 0.2%가 붙습니다.`,
    tables: [
      {
        caption: "1주택이 되는 아파트 매매, 등기소 방문 신청 기준",
        columns: [
          { key: "price", header: "매매가" },
          { key: "rate", header: "취득세율" },
          { key: "small", header: "85㎡ 이하 합계" },
          { key: "large", header: "85㎡ 초과 합계" },
        ],
        rows: prices.map((price) => ({
          price: moneyLabel(price),
          rate: rateOf("real-estate-sale-cost", { salePrice: String(price) }),
          small: won(sale(price, { smallHouse: "yes" })),
          large: won(sale(price)),
        })),
        note: BASIS_NOTE,
      },
      {
        caption: "주택 수·부동산 종류에 따라 달라지는 경우(85㎡ 초과 기준)",
        columns: [
          { key: "kind", header: "구분" },
          { key: "rate", header: "취득세율" },
          { key: "three", header: "3억원일 때" },
          { key: "five", header: "5억원일 때" },
        ],
        rows: ([
          { label: "토지·상가·오피스텔", extra: { propertyType: "other" } },
          { label: "농지(논·밭·과수원)", extra: { propertyType: "farmland" } },
          { label: "취득 후 3주택(조정대상지역 밖)", extra: { houseCount: "3" } },
          { label: "취득 후 4주택 이상(조정대상지역 밖)", extra: { houseCount: "4" } },
        ] as { label: string; extra: ToolCalculatorInput }[]).map(({ label, extra }) => ({
          kind: label,
          rate: rateOf("real-estate-sale-cost", { salePrice: "300000000", ...extra }),
          three: won(sale(300_000_000, extra)),
          five: won(sale(500_000_000, extra)),
        })),
        note: "단독주택처럼 토지와 건물이 따로 등기되면 등기신청수수료가 부동산마다 붙습니다. 일시적 2주택·생애최초 감면은 따로 확인합니다.",
      },
    ],
  };
}

function inheritanceBlock(): CostExampleBlock {
  const values = [100, 200, 300, 400, 500, 700, 1_000].map((n) => n * 1_000_000);
  const inh = (value: number, extra: ToolCalculatorInput = {}) =>
    totalOf("inheritance-registration-cost", { propertyValue: String(value), ...extra });
  const three = inh(300_000_000);
  const threeHomeless = inh(300_000_000, { homelessSpecial: "yes" });
  return {
    id: "cost-examples-inheritance",
    title: "공시가격별 상속등기 비용 예시",
    lead: `공시가격 3억원 아파트(85㎡ 초과)를 상속받으면 취득세 2.8%에 지방교육세·농어촌특별세와 등기신청수수료를 더해 약 ${won(three)}입니다. 상속받는 가구가 무주택이라 1주택이 되면 같은 아파트도 약 ${won(threeHomeless)}으로 줄어듭니다.`,
    tables: [
      {
        caption: "부동산 1개, 등기소 방문 신청 기준(상속 취득세는 공시가격으로 계산)",
        columns: [
          { key: "value", header: "공시가격(시가표준액)" },
          { key: "large", header: "주택 85㎡ 초과" },
          { key: "small", header: "주택 85㎡ 이하" },
          { key: "homeless", header: "무주택 1주택 특례" },
          { key: "other", header: "토지·상가" },
          { key: "farm", header: "농지" },
        ],
        rows: values.map((value) => ({
          value: moneyLabel(value),
          large: won(inh(value)),
          small: won(inh(value, { smallHouse: "yes" })),
          homeless: won(inh(value, { homelessSpecial: "yes" })),
          other: won(inh(value, { propertyType: "other" })),
          farm: won(inh(value, { propertyType: "farmland" })),
        })),
        note: BASIS_NOTE,
      },
    ],
  };
}

function companyBlock(): CostExampleBlock {
  const capitals = [1_000_000, 5_000_000, 10_000_000, 28_125_000, 50_000_000, 100_000_000, 300_000_000, 1_000_000_000];
  const co = (capital: number, extra: ToolCalculatorInput = {}) =>
    totalOf("company-establishment-cost", { capital: String(capital), ...extra });
  return {
    id: "cost-examples-company",
    title: "자본금별 법인설립 비용 예시",
    lead: `부산에 본점을 두고 자본금 1,000만원으로 주식회사를 세우면 등록면허세·지방교육세와 등기신청수수료는 전자신청 기준 약 ${won(co(10_000_000, { filingMethod: "electronic" }))}입니다. 자본금 2,812만 5천원까지는 최저세액이 적용돼 세금이 같고, 그보다 크면 자본금의 0.48%씩 늘어납니다.`,
    tables: [
      {
        caption: "주식회사 발기설립, 본점 소재지별",
        columns: [
          { key: "capital", header: "자본금" },
          { key: "license", header: "등록면허세" },
          { key: "edu", header: "지방교육세" },
          { key: "busanE", header: "부산 합계(전자신청)" },
          { key: "busanP", header: "부산 합계(방문 신청)" },
          { key: "seoul", header: "과밀억제권역 합계(전자신청)" },
        ],
        rows: capitals.map((capital) => ({
          capital: moneyLabel(capital),
          license: won(itemOf("company-establishment-cost", { capital: String(capital) }, "등록면허세")),
          edu: won(itemOf("company-establishment-cost", { capital: String(capital) }, "지방교육세")),
          busanE: won(co(capital, { filingMethod: "electronic" })),
          busanP: won(co(capital)),
          seoul: won(co(capital, { filingMethod: "electronic", overcrowded: "yes" })),
        })),
        note: "과밀억제권역은 서울 등 수도권 일부 지역이며 산업단지·중과 제외 업종은 예외가 있습니다. 자본금 10억원 이상은 정관 공증 수수료가 더 듭니다. 법인인감 도장·잔고증명서 실비와 법무사 보수는 들어 있지 않습니다.",
      },
    ],
  };
}

function courtBlock(procedure: "renunciation" | "qualified"): CostExampleBlock {
  const label = procedure === "qualified" ? "한정승인" : "상속포기";
  const court = (n: number, courtFiling = "paper") =>
    totalOf("inheritance-court-cost", { applicants: String(n), procedure, courtFiling });
  const people = [1, 2, 3, 4, 5, 6];
  return {
    id: `cost-examples-${procedure}`,
    title: `신고인 수별 ${label} 법원 비용 예시`,
    lead:
      procedure === "qualified"
        ? `배우자와 자녀 둘, 세 명이 함께 한정승인을 신고하면 가정법원에 내는 인지대와 송달료는 약 ${won(court(3))}입니다. 수리된 뒤 채권자에게 알리는 신문 공고비는 따로 듭니다.`
        : `배우자와 자녀 둘, 세 명이 함께 상속포기를 신고하면 가정법원에 내는 인지대와 송달료는 약 ${won(court(3))}입니다. 취득세나 등기신청수수료는 들지 않습니다.`,
    tables: [
      {
        caption: `${label} 신고 때 가정법원에 내는 실비`,
        columns: [
          { key: "n", header: "신고인 수" },
          { key: "stamp", header: "인지대" },
          { key: "service", header: "송달료(6회분)" },
          { key: "paper", header: "합계(방문·우편)" },
          { key: "e", header: "합계(전자소송)" },
        ],
        rows: people.map((n) => ({
          n: `${n}명`,
          stamp: won(itemOf("inheritance-court-cost", { applicants: String(n), procedure }, "인지대")),
          service: won(itemOf("inheritance-court-cost", { applicants: String(n), procedure }, "송달료")),
          paper: won(court(n)),
          e: won(court(n, "electronic")),
        })),
        note: "송달료는 1회 5,640원(2026년 7월 1일부터)이며 쓰고 남은 금액은 돌려받습니다. 가족관계증명서 등 증명서 발급비와 법무사 보수는 들어 있지 않습니다.",
      },
    ],
  };
}

function overviewBlock(): CostExampleBlock {
  const rows = [
    {
      task: "상속등기",
      example: "공시가격 3억원 아파트(85㎡ 초과) 1채",
      total: totalOf("inheritance-registration-cost", { propertyValue: "300000000" }),
    },
    {
      task: "아파트 매매 이전",
      example: "5억원 아파트(85㎡ 이하), 1주택",
      total: totalOf("real-estate-sale-cost", { salePrice: "500000000", smallHouse: "yes" }),
    },
    {
      task: "법인설립",
      example: "부산 본점, 자본금 1,000만원, 전자신청",
      total: totalOf("company-establishment-cost", { capital: "10000000", filingMethod: "electronic" }),
    },
    {
      task: "상속포기",
      example: "배우자·자녀 둘, 3명 신고",
      total: totalOf("inheritance-court-cost", { applicants: "3" }),
    },
  ];
  return {
    id: "cost-examples-overview",
    title: "업무별 세금·실비 대표 예시",
    lead: "같은 '법무사 비용'이라도 업무마다 법으로 정해진 돈의 크기가 크게 다릅니다. 부동산이 오가는 업무는 세금이 대부분이고, 가정법원 신고는 실비가 한 사람에 4만 원이 되지 않습니다.",
    tables: [
      {
        caption: "보수를 빼고 법으로 정해진 금액만 더한 값",
        columns: [
          { key: "task", header: "업무" },
          { key: "example", header: "예시 조건" },
          { key: "total", header: "세금·실비 합계" },
        ],
        rows: rows.map((r) => ({ task: r.task, example: r.example, total: won(r.total) })),
        note: BASIS_NOTE,
      },
    ],
  };
}

const BLOCKS_BY_PATH: Record<string, () => CostExampleBlock> = {
  "/소유권이전등기비용": saleBlock,
  "/상속등기비용": inheritanceBlock,
  "/법인설립등기비용": companyBlock,
  "/상속포기비용": () => courtBlock("renunciation"),
  "/한정승인비용": () => courtBlock("qualified"),
  "/부산법무사비용": overviewBlock,
};

export function getCostExampleBlock(path: string): CostExampleBlock | null {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // 이미 디코딩된 경로
  }
  return BLOCKS_BY_PATH[decoded]?.() ?? null;
}

/** llms.txt·llms-full.txt용: 예시 표가 있는 비용 안내 전부 */
export function getAllCostExampleBlocks(): { path: string; block: CostExampleBlock }[] {
  return Object.entries(BLOCKS_BY_PATH).map(([path, build]) => ({ path, block: build() }));
}

/** 표를 마크다운으로 — AI가 숫자를 그대로 인용할 수 있게 */
export function costTableToMarkdown(table: ContentTable): string[] {
  const head = `| ${table.columns.map((c) => c.header).join(" | ")} |`;
  const sep = `| ${table.columns.map(() => "---").join(" | ")} |`;
  const rows = table.rows.map((r) => `| ${table.columns.map((c) => r[c.key] ?? "").join(" | ")} |`);
  return [`${table.caption}`, "", head, sep, ...rows, ...(table.note ? ["", table.note] : [])];
}
