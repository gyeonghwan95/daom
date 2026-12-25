import type { CaseFileConfig } from "./kinds";
import { parseKrDate, parseYmd, saleDeadline } from "@/lib/home-hero-scene";
import { dateToYmd } from "@/lib/situation-memory";

/** 정리표 기한 한 줄(날짜는 YYYY-MM-DD) */
export type CaseFileRow = { label: string; date: string; note?: string };

/**
 * 정리표 날짜 질문의 답(YYYY-MM-DD)으로 기한 줄을 계산한다 — 정리표(CaseFileCard)와
 * 본문 기한 미리보기(MyCaseReading)가 같은 함수를 써서 두 곳 날짜가 어긋나지 않는다.
 * 계산기 묶음은 무거워서 부를 때만 불러온다.
 */
export async function computeCaseFileRows(
  config: CaseFileConfig,
  value: string,
): Promise<{ rows?: CaseFileRow[]; error?: string }> {
  const q = config.date;
  if (q.kind === "sale") {
    const base = parseYmd(value);
    if (!base) return { error: `${q.label}을 연-월-일로 골라 주세요.` };
    return {
      rows: [
        {
          label: "취득세 신고·납부와 소유권이전등기 신청 기한",
          date: dateToYmd(saleDeadline(base)),
          note: "잔금일부터 60일",
        },
      ],
    };
  }
  const { runToolCalculator } = await import("@/lib/tools/calculators");
  const result = runToolCalculator(q.calculatorType, { [q.field]: value, ...(q.extra ?? {}) });
  if (result.invalid) return { error: result.summary };
  const rows: CaseFileRow[] = [];
  for (const item of result.timeline ?? []) {
    if (!q.rows.test(item.label)) continue;
    const date = parseKrDate(item.date);
    if (date) rows.push({ label: item.label, date: dateToYmd(date), note: item.note });
  }
  return rows.length ? { rows } : { error: "날짜를 다시 확인해 주세요." };
}
