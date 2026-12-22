import { isHeirTreePage } from "@/lib/case-file/resolve";
import { claimHeirTreeSlot, getPeerPagePath } from "@/lib/internal-links/peer-context";
import { HeirTree } from "./HeirTree";

/**
 * 상속 페이지 본문에 가계도를 한 번 둔다 — 절차 레일(StepTimeline)·서류 체크(ChecklistBox documents) 가운데
 * 먼저 그려지는 곳 바로 앞. 상속인이 누구인지 알아야 서류와 절차가 정해지기 때문이다.
 */
export function HeirTreeSlot() {
  const path = getPeerPagePath();
  if (!isHeirTreePage(path) || !claimHeirTreeSlot()) return null;
  return <HeirTree />;
}
