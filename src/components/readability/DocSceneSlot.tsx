import { DocScene } from "@/components/readability/DocScene";
import { claimDocSceneSlot, getPeerPagePath } from "@/lib/internal-links/peer-context";

/** 업무 페이지가 아닌 곳 — 글·질문·사례 */
const NOT_SERVICE = /^\/(?:blog|faq|cases|services\/cases|업무사례|resources|media|notices)(?:\/|$)/;

/** 서류 3D 장면 — 업무 페이지의 첫 '내 서류 체크' 아래에 한 번만 */
export function DocSceneSlot({ items }: { items: string[] }) {
  if (items.length < 3 || NOT_SERVICE.test(getPeerPagePath()) || !claimDocSceneSlot()) return null;
  return <DocScene items={items} />;
}
