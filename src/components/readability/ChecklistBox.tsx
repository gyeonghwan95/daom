import { DocSceneSlot } from "@/components/readability/DocSceneSlot";
import { DocumentChecklist } from "@/components/readability/DocumentChecklist";
import { getPeerPagePath } from "@/lib/internal-links/peer-context";
import { HeirTreeSlot } from "@/components/case-file/HeirTreeSlot";

type ChecklistBoxProps = {
  items: string[];
  note?: string;
  /**
   * 준비 서류 목록이면 true — 가진 서류를 눌러 표시하고 그 내용으로 상담을 남기는 '내 서류 체크'로 그린다(2026-12-20).
   * 비용 요인·주의점 같은 다른 목록은 지금처럼 읽는 목록으로 둔다.
   */
  documents?: boolean;
};

export function ChecklistBox({ items, note, documents = false }: ChecklistBoxProps) {
  if (items.length === 0) return null;

  if (documents) {
    const path = getPeerPagePath();
    return (
      <>
        {/* 상속 페이지면 첫 서류 체크 앞에 가계도(절차 레일보다 먼저 나오면 여기, 페이지에 한 번) */}
        <HeirTreeSlot />
        <DocumentChecklist items={items} note={note} storageKey={`${path}|${items[0]}`.slice(0, 160)} />
        {/* 스크롤에 맞춰 서류가 쌓이고 접수 도장이 찍히는 장면(화면 가까이 왔을 때만 불러온다) */}
        <DocSceneSlot items={items} />
      </>
    );
  }

  return (
    <div className="readability-checklist">
      <ul className="readability-checklist__list">
        {items.map((item) => (
          <li key={item} className="readability-checklist__item">
            <span className="readability-checklist__mark" aria-hidden>
              ✓
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      {note ? (
        <p className="readability-checklist__note">{note}</p>
      ) : null}
    </div>
  );
}
