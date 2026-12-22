/**
 * 상속 가계도(HeirTree)·내 사건 정리표(CaseFileCard)가 함께 쓰는 상속인 계산 — 법에 정해진 일반 원칙만 따른다.
 *
 * - 순위(민법 제1000조): 1순위 자녀(직계비속) → 2순위 부모(직계존속) → 3순위 형제자매 → 4순위 4촌 이내 방계혈족.
 * - 배우자(민법 제1003조): 1·2순위 상속인과 함께 상속인이 되고, 그들이 없으면 단독 상속인이다(형제자매와 함께하지 않는다).
 * - 법정상속분(민법 제1009조): 같은 순위는 똑같이 나누고, 배우자는 5할을 더한다(배우자 1.5 : 다른 상속인 1).
 *
 * 대습상속·상속포기·결격·태아 같은 개별 사정은 계산하지 않는다(화면에 그렇게 적고, 상담에서 서류로 확인한다).
 * 브라우저·테스트(node --test)에서 모두 불러 쓰므로 다른 모듈을 import하지 않는다.
 */

export type HeirInput = {
  spouse: boolean;
  /** 자녀 수(0~6) */
  children: number;
  /** 살아 계신 부모 수(0~2) — 자녀가 없을 때만 본다 */
  parents: number;
  /** 형제자매 수(0~6) — 자녀·부모·배우자가 모두 없을 때만 본다 */
  siblings: number;
};

export type HeirRole = "spouse" | "child" | "parent" | "sibling";

export type Heir = {
  key: string;
  role: HeirRole;
  label: string;
  /** 기약분수 분자/분모 */
  num: number;
  den: number;
};

export type HeirResult = {
  heirs: Heir[];
  /** 실제로 상속인이 되는 혈족 순위(배우자만 있으면 null) */
  rank: "child" | "parent" | "sibling" | null;
  /** 1~3순위·배우자가 모두 없으면 4순위 확인이 필요하다 */
  needsFourthRank: boolean;
  /** 형제자매가 있지만 배우자가 단독 상속하는 경우(화면에 이유를 적는다) */
  siblingsExcludedBySpouse: boolean;
  /** 부모가 계시지만 자녀가 있어 상속인이 아닌 경우 */
  parentsExcludedByChildren: boolean;
};

export const HEIR_LIMITS = { children: 6, parents: 2, siblings: 6 } as const;

const ROLE_WORD: Record<Exclude<HeirRole, "spouse">, string> = {
  child: "자녀",
  parent: "부모",
  sibling: "형제자매",
};

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function clampInt(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.round(value)));
}

export function normalizeHeirInput(input: Partial<HeirInput>): HeirInput {
  return {
    spouse: Boolean(input.spouse),
    children: clampInt(input.children ?? 0, HEIR_LIMITS.children),
    parents: clampInt(input.parents ?? 0, HEIR_LIMITS.parents),
    siblings: clampInt(input.siblings ?? 0, HEIR_LIMITS.siblings),
  };
}

export function computeHeirs(raw: Partial<HeirInput>): HeirResult {
  const input = normalizeHeirInput(raw);
  const rank: HeirResult["rank"] =
    input.children > 0
      ? "child"
      : input.parents > 0
        ? "parent"
        : !input.spouse && input.siblings > 0
          ? "sibling"
          : null;
  const count = rank === "child" ? input.children : rank === "parent" ? input.parents : rank === "sibling" ? input.siblings : 0;

  // 배우자 3 : 다른 상속인 2 (1.5 : 1을 정수로)
  const spouseUnits = input.spouse ? 3 : 0;
  const total = spouseUnits + count * 2;
  const heirs: Heir[] = [];
  const fraction = (units: number) => {
    const g = gcd(units, total);
    return { num: units / g, den: total / g };
  };
  if (input.spouse && total > 0) {
    heirs.push({ key: "spouse", role: "spouse", label: "배우자", ...fraction(spouseUnits) });
  }
  if (rank) {
    for (let i = 0; i < count; i += 1) {
      heirs.push({
        key: `${rank}-${i}`,
        role: rank,
        label:
          rank === "parent" && count === 2
            ? i === 0
              ? "아버지"
              : "어머니"
            : count > 1
              ? `${ROLE_WORD[rank]} ${i + 1}`
              : ROLE_WORD[rank],
        ...fraction(2),
      });
    }
  }

  return {
    heirs,
    rank,
    needsFourthRank: heirs.length === 0,
    siblingsExcludedBySpouse: input.spouse && input.children === 0 && input.parents === 0 && input.siblings > 0,
    parentsExcludedByChildren: input.children > 0 && input.parents > 0,
  };
}

/** 협의로 나눌 때 분할협의서에 서명·인감을 찍는 사람 수(상속인이 한 명이면 협의가 필요 없다) */
export function agreementSigners(result: HeirResult): number {
  return result.heirs.length >= 2 ? result.heirs.length : 0;
}

export function fractionText(heir: Pick<Heir, "num" | "den">): string {
  return heir.num === heir.den ? "전부" : `${heir.num}/${heir.den}`;
}
