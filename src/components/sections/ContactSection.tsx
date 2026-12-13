import { ContactBox } from "@/components/sections/ContactBox";
import { NapInfoBlock } from "@/components/layout/NapInfoBlock";
import { officeHours } from "@/lib/office-location";

/**
 * 상담 방법 3가지. 예전에는 글자가 든 그림(상담-대면·전화·출장.png)을 3칸으로 줄여 보여 줘서
 * 휴대폰에서 폭이 약 110px가 되어 읽을 수 없었다(2026-12-12 화면 점검). 그림 속 문장을 글로 옮겼다.
 */
const consultationMethods = [
  {
    title: "대면 상담",
    // 드문 글자('뵙'·'앉')가 들어가면 이 페이지만 약 177KB 글꼴 조각을 더 받는다(2026-12-12 점검) — 흔한 글자로 쓴다.
    body: "정확하고 세심한 상담이 필요할 때는 사무소에서 직접 만나 상담합니다. 마주한 자리에서 사안을 검토하며, 가장 합리적인 해결 방안을 함께 고민합니다.",
    note: "방문은 예약 후 이용해 주세요.",
  },
  {
    title: "전화 상담",
    body: "시간과 장소에 구애받지 않고 편하게 상담받으세요. 고객님의 상황을 먼저 듣고, 필요한 법률 절차와 방향을 안내해 드립니다.",
    note: officeHours.weekday,
  },
  {
    title: "출장 상담",
    body: "사무소 방문이 어려운 고객, 법인 고객을 위해 찾아가는 출장 상담을 제공합니다.",
    note: "일정 조율 및 소정의 출장비가 발생할 수 있습니다.",
  },
] as const;

export function ContactSection() {
  return (
    <div className="space-y-6 md:space-y-8">
      <section
        id="contact-info"
        className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)] card-surface overflow-hidden"
      >
        <div className="border-b border-beige-dark bg-beige/30 px-5 py-5 md:px-8 md:py-6">
          <h2 className="section-heading">사무소 연락처</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy/70 md:text-base">
            네이버 플레이스와 홈페이지 어디서 보셔도 같은 번호로 안윤정 법무사에게 연결됩니다.
          </p>
        </div>
        <div className="p-5 md:p-8">
          <NapInfoBlock variant="contact" showBusinessRegistration />
        </div>
      </section>

      <section
        id="consultation-methods"
        className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)] card-surface p-5 md:p-8"
      >
        <h2 className="section-heading">상담 방법</h2>
        <p className="mt-2 text-sm leading-relaxed text-navy/70 md:text-base">
          대면·전화·출장 상담 등 편하신 방법으로 문의해 주세요.
        </p>
        <ul className="mt-5 grid gap-3 md:mt-6 md:grid-cols-3 md:gap-4">
          {consultationMethods.map((method) => (
            <li
              key={method.title}
              className="flex flex-col rounded-xl border border-beige-dark bg-beige/30 p-4 md:p-5"
            >
              <h3 className="text-base font-semibold text-navy">{method.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-navy/80">{method.body}</p>
              <p className="mt-3 text-xs font-medium text-navy/70">{method.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="contact-form"
        className="section-anchor scroll-mt-[calc(var(--header-height)+1rem)]"
      >
        <ContactBox />
      </section>
    </div>
  );
}
