import { defaultContact } from "@/lib/contact";

/**
 * 메일·텔레그램이 모두 실패해 문의가 보관함에만 남았을 때(서버 응답 queued) 완료 화면에 덧붙이는 안내(2026-12-06).
 * 문의는 받았지만 사무소가 늦게 볼 수 있으니, 급한 분은 전화하도록 알린다.
 */
export function InquiryQueuedNote({ className }: { className?: string }) {
  const tel = defaultContact.phone.replace(/\D/g, "");
  return (
    <p className={className ?? "inquiry-queued-note"}>
      문의 내용은 저장됐습니다. 다만 지금 사무소 알림이 늦어지고 있어 확인이 평소보다 늦을 수 있습니다. 급하시면{" "}
      <a href={`tel:${tel}`}>{defaultContact.phone}</a>로 전화 주세요.
    </p>
  );
}
