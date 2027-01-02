import { classifyArticleTopic } from "@/lib/article-visuals/topics";
import { pageToolCallout } from "@/lib/tools/page-tool-callout";
import { caseFileKindForCalculator, type CaseFileKind } from "./kinds";

/**
 * 이 페이지 첫 화면에 '내 사건 정리표'를 둘지, 둔다면 어떤 업무인지(서버에서만 판단).
 *
 * - 본문 안 기한 계산(page-tool-callout의 inline 다섯 가지)이 붙는 페이지와 같은 판단을 쓴다 — 이제 그 계산은 첫 화면으로 올라온다.
 * - 매매 소유권이전 주제는 잔금일 60일 기한이 있어 따로 더한다.
 * - 업무 안내가 아닌 화면(계산기 자체·업무사례 이야기·강의·글 목록 등)에는 두지 않는다.
 */
const SKIP =
  /^\/(?:tools|cases|services\/cases|blog|faq|media|notices|공지사항|press|reviews|about|contact|search|privacy|terms|resources|강의이력|lectures)(?:\/|$)|강의|특강|교육|강사|강연|세미나/;

function decode(path: string): string {
  try {
    return decodeURIComponent(path).normalize("NFC");
  } catch {
    return path.normalize("NFC");
  }
}

export function resolveCaseFileKind(rawPath: string | undefined, title?: string): CaseFileKind | null {
  if (!rawPath) return null;
  const path = decode(rawPath).replace(/\/$/, "") || "/";
  if (path === "/" || SKIP.test(path)) return null;

  const callout = pageToolCallout(path, title);
  if (callout?.inline) return caseFileKindForCalculator(callout.inline.calculatorType);

  const { topic } = classifyArticleTopic({ path, title });
  if (topic.key === "sale") return "sale";
  return null;
}

/**
 * 상속 가계도(HeirTree)를 둘 페이지 — 상속·상속등기 주제의 업무 안내(상속포기·한정승인·유류분처럼 결이 다른 주제는 뺀다).
 * 업무사례 이야기·계산기·글 목록에는 두지 않는다.
 */
export function isHeirTreePage(rawPath: string | undefined, title?: string): boolean {
  if (!rawPath) return false;
  const path = decode(rawPath).replace(/\/$/, "") || "/";
  if (path === "/" || SKIP.test(path)) return false;
  if (/포기|한정승인|단순승인|유류분|기여분|특별수익|재산채무|대표자.?사망|선박|임대인|집주인|renunciation|qualified/.test(path)) return false;
  const { topic } = classifyArticleTopic({ path, title });
  return topic.key === "inheritance" || topic.key === "inheritance-registration";
}
