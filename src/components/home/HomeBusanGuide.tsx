import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { BUSAN_REGISTRY_OFFICES } from "@/lib/geo/busan-registry";
import { TextLink } from "@/components/ui/TextLink";
import { ScrollTable } from "@/components/ui/ScrollTable";
import { Disclosure } from "@/components/ui/Disclosure";
import { Tabs } from "@/components/ui/Tabs";
import { HomeSectionHead } from "@/components/home/HomeSectionHead";
import { animateOrder } from "@/lib/animate-style";
import { consultationDecisionLine } from "@/lib/consultation-copy";

/**
 * 홈 — 부산에서 법무사를 찾는 분이 가장 먼저 묻는 것(어떻게 맡기나, 어디에 접수하나, 비용은 어떻게 나뉘나, 무료 상담은 어디인가)을
 * 두 장의 선택 카드와 접는 상세 표로 답한다. 표·출처는 <details> 안에 두어 첫 화면의 글을 줄이되 HTML에는 그대로 남긴다. 관할은 src/lib/geo/busan-registry.ts(공식 출처 기록)만 쓰고,
 * 법원 관할은 사이트에 이미 확인된 문장 범위만 적는다. 금액은 쓰지 않는다(비용 페이지로 연결).
 */
const REGISTRY_ORDER = ["deunggiguk", "dongbu", "nambusan", "seobu", "bukbusan"] as const;

const COURTS = [
  {
    work: "상속포기·한정승인",
    where: "고인의 마지막 주소지(상속개시지) 관할 가정법원 — 부산이면 부산가정법원",
    href: "/부산가정법원상속",
  },
  {
    work: "개인회생·파산",
    where: "채무자 주소지 관할 법원 — 부산 거주자는 부산회생법원 관할인 경우가 많습니다",
    href: "/부산회생법원법무사",
  },
  {
    work: "법인등기(상업등기)",
    where: "법인 본점이 부산이면 부산지방법원 등기국 관할인 경우가 많습니다",
    href: "/부산법인등기",
  },
] as const;

const COSTS = [
  {
    title: "법무사 수임료",
    body: "서류 작성, 등기소·법원 접수, 보정 대응 등 법무사가 하는 일에 대한 보수입니다. 사건 난이도와 서류 수에 따라 달라집니다.",
  },
  {
    title: "공과금·실비",
    body: "등록면허세·취득세·국민주택채권(등기), 인지대·송달료(법원 신청), 증명서 발급비처럼 기관에 내는 돈입니다. 법령·고시 기준으로 계산되어 사무소에 따라 크게 달라지지 않습니다.",
  },
] as const;

/**
 * '부산 법무사' 검색 결과 상단은 법원·시청 무료 법률상담 안내다. 같은 질문(어디서 법무사 상담을 받나)에
 * 공공 창구와 사무소 의뢰를 나란히 사실대로 보여 준다. 일정·장소는 2026-10-18 각 기관 페이지에서 확인한 범위만 쓴다.
 */
const CONSULT_PLACES = [
  {
    place: "부산법원종합청사 무료 법무사 상담",
    when: "평일 10:00–12:00 법무사(13:00–15:00 변호사). 연제구 법원로 31, 2층 211·212호(일부 안내는 213호 포함). 번호표 순서, 전화 예약 없음. 고등·가정·회생 공식 안내가 같은 장소를 가리킵니다",
    fit: "절차를 짧게 물어보고 싶을 때",
    href: "https://busan.scourt.go.kr/bsgodung/civil/civil_03/lawadvice_01/index.html",
    linkLabel: "부산고등법원 법률상담안내",
  },
  {
    place: "부산시청 시민 무료법률상담실",
    when: "시청 1층. 부산에 주소·거소가 있는 시민. 화·목 10:00–12:00, 14:00–16:00. 사전예약 필수(법무담당관실 051-888-2297 등은 예약 전용, 그 번호로 상담하지 않음)",
    fit: "생활법률 전반을 예약해 상담받고 싶을 때",
    href: "https://www.busan.go.kr/depart/freelegaladvice",
    linkLabel: "부산광역시 무료 법률상담",
  },
  {
    place: "부산지방법무사회",
    when: "연제구 법원남로 9번길 6-1 법무사회관. 등록 법무사 단체 소식·연락처 안내. 개별 사건을 맡기는 창구는 아닙니다",
    fit: "법무사 단체와 등록 여부를 확인할 때",
    href: "https://bsajar.kabl.kr/index.do",
    linkLabel: "부산지방법무사회",
  },
] as const;

const FIRST_CHECK = [
  {
    work: "상속",
    need: "사망일, 상속인 구성, 부동산·빚 유무",
    href: "/부산상속법무사",
    label: "상속 절차 안내",
  },
  {
    work: "부동산등기",
    need: "매매·증여 여부, 잔금일, 등기부",
    href: "/부산부동산등기",
    label: "부동산등기 안내",
  },
  {
    work: "법인 신설",
    need: "상호 후보, 본점, 자본금·임원 구성",
    href: "/부산법인설립등기",
    label: "법인설립 안내",
  },
  {
    work: "법인 변경",
    need: "등기사항증명서, 바꿀 임원·본점·목적",
    href: "/부산법인등기",
    label: "법인등기 안내",
  },
  {
    work: "개인회생·파산",
    need: "주소지, 소득과 빚의 개요",
    href: "/개인회생파산",
    label: "회생·파산 안내",
  },
] as const;

/** 공공 상담 공식 안내 — 2026-10-18 각 기관 페이지에서 확인 */
const COURT_LINKS = [
  { href: "https://busan.scourt.go.kr/bsgodung/civil/civil_03/lawadvice_01/index.html", label: "부산고등법원 안내" },
  { href: "https://busan.scourt.go.kr/bsfamily/civil/civil_03/lawadvice_01/index.html", label: "부산가정법원 안내" },
  { href: "https://bsb.scourt.go.kr/bsb/civil/civil_02/index.html", label: "부산회생법원 안내" },
  { href: "https://www.busan.go.kr/depart/freelegaladvice", label: "부산시 무료 법률상담" },
] as const;

/** 사무소에 맡기면 진행되는 순서 */
const OFFICE_STEPS = [
  { step: "01", title: "상황 확인", body: "전화·카카오톡으로 남긴 내용을 먼저 봅니다" },
  { step: "02", title: "범위·서류·비용 안내", body: "보수와 공과금을 나눠 알려 드립니다" },
  { step: "03", title: "작성·접수·보정", body: "맡기시면 끝까지 직접 진행합니다" },
] as const;

export function HomeBusanGuide() {
  const firstCheck = (
    <div>
      <h3 className="home-tab-title">맡길 때 먼저 알려 주시면 되는 것</h3>
      <p className="mt-1 text-sm leading-relaxed text-navy/75">
        업무명을 몰라도 됩니다. 아래만 있어도 먼저 안내해 드릴 수 있습니다.
      </p>
      <ul className="home-first-check mt-4 grid gap-2.5 sm:grid-cols-2">
        {FIRST_CHECK.map((row) => (
          <li key={row.work}>
            <Link href={row.href} className="spotlight card-action block h-full px-4 py-3 no-underline">
              <span className="block text-[0.95rem] font-bold text-navy">{row.work}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-navy/75">{row.need}</span>
              <span className="sr-only"> — {row.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const publicConsult = (
    <div>
      <h3 className="home-tab-title">법원 무료 법률상담을 찾는 경우</h3>
      <p className="mt-1 text-sm leading-relaxed text-navy/75">
        짧은 질문에 답하는 창구입니다. 서류 작성과 등기소·법원 접수, 보정은 따로 준비하셔야 합니다.
      </p>
      <dl className="mt-4 grid gap-2.5 text-sm sm:grid-cols-2">
        <div className="card-static px-4 py-3">
          <dt className="font-bold text-navy">부산법원종합청사</dt>
          <dd className="mt-0.5 leading-relaxed text-navy/75">
            연제구 법원로 31, 2층 211·212호 · 평일 10:00–12:00 법무사 상담 · 번호표 순서, 전화 예약 없음
          </dd>
        </div>
        <div className="card-static px-4 py-3">
          <dt className="font-bold text-navy">부산시청 시민 무료법률상담실</dt>
          <dd className="mt-0.5 leading-relaxed text-navy/75">1층 · 화·목 사전예약제</dd>
        </div>
      </dl>
      <Disclosure summary="창구별 운영 안내와 공식 링크" className="mt-4">
        <p className="text-sm leading-relaxed text-navy/75">
          부산고등법원·부산가정법원·부산회생법원 안내가 같은 청사 상담실을 가리킵니다. 일정은 바뀔 수 있으니 방문 전 공식 안내를
          확인하세요.
        </p>
        <div className="mt-3 rounded-xl border border-beige-dark bg-white">
          <table className="block w-full text-left text-sm">
            <caption className="sr-only">부산 법무사 상담 창구 비교</caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">창구</th>
                <th scope="col">이용 방법</th>
                <th scope="col">이럴 때</th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-beige-dark">
              {CONSULT_PLACES.map((p) => (
                <tr key={p.place} className="block px-4 py-3 align-top">
                  <th scope="row" className="block font-semibold text-navy">
                    <a href={p.href} target="_blank" rel="noopener noreferrer" className="tap-44 underline underline-offset-2">
                      {p.place}
                      <span className="sr-only"> (새 창)</span>
                    </a>
                  </th>
                  <td className="mt-1 block leading-relaxed text-navy/85">{p.when}</td>
                  <td className="mt-1 block text-navy/85">
                    <span className="font-medium text-navy">이럴 때 · </span>
                    {p.fit}
                  </td>
                </tr>
              ))}
              <tr className="block bg-[var(--surface-muted)]/50 px-4 py-3 align-top">
                <th scope="row" className="block font-semibold text-navy">
                  <Link href="/부산법무사상담" className="tap-44 underline underline-offset-2">
                    다옴법무사사무소
                  </Link>
                </th>
                <td className="mt-1 block leading-relaxed text-navy/85">
                  해운대구 센텀동로 200. 전화·카카오톡으로 먼저 상황을 남기고, 방문은 평일 09:00–18:00 예약 후 이용
                </td>
                <td className="mt-1 block text-navy/85">
                  <span className="font-medium text-navy">이럴 때 · </span>
                  상담 뒤 서류 작성·접수·보정까지 안윤정 법무사에게 맡길 때
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 text-sm">
          {COURT_LINKS.map((link) => (
            <li key={link.href}>
              <TextLink href={link.href} className="inline-flex min-h-11 items-center">
                {link.label}
              </TextLink>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-navy/70">
          출처: {CONSULT_PLACES.map((p) => p.linkLabel).join(", ")} · 부산가정법원·부산회생법원 법률상담안내(2026년 10월 18일 확인).
        </p>
      </Disclosure>
    </div>
  );

  const jurisdiction = (
    <div>
      <h3 className="home-tab-title">어디에 접수하나요</h3>
      <p className="mt-1 text-sm leading-relaxed text-navy/75">
        법무사가 대신 접수하는 기관은 업무 종류와 부동산·주소 소재지로 정해집니다. 아래는 부산 기준이며, 정확한 접수처는 등기부와 주소를
        보고 상담 때 다시 확인합니다.
      </p>
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div>
          <h4 className="text-sm font-bold text-navy">부동산등기 관할 (매매·증여·상속 등)</h4>
          <ScrollTable className="mt-2 rounded-xl border border-beige-dark bg-white">
            <table className="w-full min-w-[20rem] text-left text-sm">
              <caption className="sr-only">부산 구·군별 부동산등기 관할 등기소</caption>
              <thead className="bg-[var(--surface-muted)] text-navy/70">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">구·군</th>
                  <th scope="col" className="px-3 py-2 font-semibold">관할 등기소</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-dark">
                {REGISTRY_ORDER.map((id) => {
                  const office = BUSAN_REGISTRY_OFFICES[id];
                  return (
                    <tr key={id} className="align-top">
                      <td className="px-3 py-2 text-navy/85">{office.districts.join("·")}</td>
                      <td className="px-3 py-2 font-medium text-navy">
                        {id === "deunggiguk" ? (
                          <Link href="/부산지방법원등기국" className="tap-44 underline underline-offset-2">
                            {office.name}
                          </Link>
                        ) : (
                          office.name
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ScrollTable>
          <p className="mt-2 text-xs leading-relaxed text-navy/70">
            2021년부터 부산진·중부산·금정등기소 사무는 부산지방법원 등기국으로 통합되었습니다. 출처: 등기정보광장, 부산지방법원
            동부·서부지원 안내.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-bold text-navy">법원·법인 관련 업무</h4>
          <ul className="mt-2 divide-y divide-beige-dark rounded-xl border border-beige-dark bg-white px-4">
            {COURTS.map((c) => (
              <li key={c.work} className="py-2.5">
                <TextLink href={c.href}>{c.work}</TextLink>
                <p className="mt-0.5 text-sm leading-relaxed text-navy/75">{c.where}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );

  const costs = (
    <div>
      <h3 className="home-tab-title">비용은 두 가지로 나뉩니다</h3>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {COSTS.map((c) => (
          <div key={c.title} className="card-static px-4 py-3.5">
            <dt className="font-semibold text-navy">{c.title}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-navy/75">{c.body}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-navy/75">
        비용을 확인하실 때는 총액보다 두 항목을 나눠 보시면 정확합니다.{" "}
        <Link href="/부산법무사비용" className="font-semibold text-navy underline underline-offset-2">
          부산 법무사 비용 안내
        </Link>
      </p>
    </div>
  );

  return (
    <section id="busan-guide" className="home-busan w-full bg-white py-12 md:py-16 lg:py-8">
      <Container>
        <HomeSectionHead
          label="Busan guide"
          title="부산 법무사에게 맡기는 순서, 접수할 곳, 비용"
          description="등기소와 법원에 낼 서류는 안윤정 법무사가 직접 작성하고 접수합니다. 사무소는 부산 해운대구 센텀에 있습니다. 접수할 곳은 부동산과 주소에 따라 정해지고, 비용은 보수와 공과금으로 나눠 먼저 알려 드립니다. 짧은 질문이라면 법원·시청 무료 법률상담실도 이용하실 수 있습니다."
        />

        <div className="home-busan__body mt-6 grid gap-5 lg:grid-cols-12 lg:gap-6">
          {/* 맡길 일을 먼저 보여 준다: 무료상담 안내가 앞에 있으면 방문자가 그 주소로 떠났다(2026-11-15 전환 점검) */}
          <section
            aria-labelledby="busan-guide-office-title"
            className="home-busan__office flex flex-col rounded-2xl p-5 md:p-6 lg:col-span-5"
            data-animate
            style={animateOrder(1)}
          >
            <p className="text-xs font-bold tracking-[0.08em] text-white/70">사무소 의뢰</p>
            <h3 id="busan-guide-office-title" className="mt-1.5 text-xl font-bold text-white md:text-2xl">
              서류 작성과 접수까지 맡기실 때
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/80 md:text-[0.95rem]">
              안윤정 법무사가 사안을 확인한 뒤 업무 범위, 준비서류, 보수와 공과금 구분을 안내합니다.
            </p>
            <ol className="home-busan__steps mt-5">
              {OFFICE_STEPS.map((item) => (
                <li key={item.step}>
                  <span className="home-busan__step-num">{item.step}</span>
                  <span>
                    <span className="block text-sm font-bold text-white">{item.title}</span>
                    <span className="block text-xs leading-relaxed text-white/70">{item.body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm leading-relaxed text-white/75">
              {consultationDecisionLine} 평일 2시간 안에 회신합니다.
            </p>
            <div className="mt-auto pt-5">
              <Link href="/contact" className="home-busan__cta">
                다옴법무사사무소에 상담하기
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-white/60">
              소송 대리와 형사 변론은 변호사 업무입니다. 안윤정 법무사는 부산지방법원 동부지원 무료법률상담(부산지방법무사회)에도
              참여하고 있습니다.
            </p>
          </section>

          <div className="lg:col-span-7" data-animate style={animateOrder(2)}>
            <Tabs
              label="부산 법무사 상담 안내"
              transitionName="home-busan-tabs"
              className="home-busan__tabs"
              tabs={[
                { id: "first", label: "먼저 알려 주실 것", content: firstCheck },
                { id: "where", label: "어디에 접수하나요", content: jurisdiction },
                { id: "cost", label: "비용 구분", content: costs },
                { id: "public", label: "공공 무료 상담", content: publicConsult },
              ]}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
