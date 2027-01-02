import Image from "next/image";
import Link from "next/link";
import { targetPhotos } from "@/lib/lectures/target-photos";

const STAGES = [
  { photo: targetPhotos.mandukHall, number: "171명", place: "만덕고 중강당", detail: "무대 강연 110분", href: "/강의이력/manduk-high-school-real-estate-2026-12-18" },
  { photo: targetPhotos.busanCentralHall, number: "약 120명", place: "부산중앙고 시청각실", detail: "객석 강연 90분", href: "/강의이력/busan-central-high-school-real-estate-2026-11-30" },
  { photo: targetPhotos.busanEducationOffice, number: "90분", place: "부산광역시교육청", detail: "직원 회의실 특강", href: "/강의이력/busan-education-office-real-estate-2026-12-29" },
  { photo: targetPhotos.citizenWeek1, number: "4회", place: "부산광역시립시민도서관", detail: "야간 연속 시민 강좌", href: "/강의이력/busan-citizen-library-life-law" },
] as const;

/** 무대 크기별 실제 강의 — 첫 사진(가장 큰 무대)을 크게 보여 준다 */
export function EventStageProof() {
  return (
    <div className="stage-proof">
      {STAGES.map((item, i) => (
        <Link key={item.href} href={item.href} className={`stage-proof__card${i === 0 ? " stage-proof__card--main" : ""}`}>
          <Image src={item.photo.src} alt={item.photo.alt} fill sizes={i === 0 ? "(max-width:1024px) 100vw, 900px" : "(max-width:640px) 100vw, 300px"} className="object-cover" />
          <span className="stage-proof__text">
            <strong>{item.number}</strong>
            <span>{item.place}</span>
            <small>{item.detail} →</small>
          </span>
        </Link>
      ))}
    </div>
  );
}
