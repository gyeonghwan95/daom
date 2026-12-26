import Image from "next/image";
import Link from "next/link";
import { CopyAddressButton } from "@/components/contact/CopyAddressButton";
import { VisitNoticeBanner } from "@/components/contact/VisitNoticeBanner";
import { Container } from "@/components/layout/Container";
import { HomeSectionActionLink } from "@/components/home/HomeSectionActionLink";
import { OfficeMap } from "@/components/map/OfficeMap";
import { Reveal } from "@/components/motion/Reveal";
import { getNapInfo } from "@/lib/business-info";
import { getContactInfo, getPhoneHref } from "@/lib/contact";
import { officeHours, officeLocation } from "@/lib/office-location";
import { PageGallery } from "@/components/media/PageGallery";
import { Disclosure } from "@/components/ui/Disclosure";
import { animateOrder } from "@/lib/animate-style";

export function HomePlaceGuide() {
  const nap = getNapInfo();
  const { phone } = getContactInfo();

  return (
    <section className="home-place-guide w-full py-10 md:py-12 lg:py-7">
      <Container className="home-place__shell">
        <Reveal className="home-place__head">
          <p className="home-section-label text-navy-light">Visit</p>
          <h2 className="home-place__title">오시는 길</h2>
          <p className="home-place__lede">
            {officeLocation.areaLabel} · {officeLocation.subway}
          </p>
        </Reveal>

        {/* 사진 카드는 왼쪽 좁은 칸, 지도·정보는 오른쪽 — 한 화면 안에 들어가게(예전 2,110px) */}
        <div className="home-place__layout">
        <div className="home-place__figure" data-animate style={animateOrder(1)}>
          <figure className="home-place__photo">
            <Image
              src="/image/home-office-visit.jpg"
              alt="사무실 책상에서 서류를 앞에 두고 앉아 있는 안윤정 법무사"
              width={1600}
              height={1199}
              sizes="(max-width: 64rem) 100vw, 28rem"
              className="home-place__photo-img"
            />
            <figcaption>
              {officeLocation.shortAddress} {officeLocation.room}. {officeHours.weekday}, 방문은 예약 후 이용해 주세요.
            </figcaption>
          </figure>
        </div>

        <div className="home-place__panel" data-animate style={animateOrder(2)}>
          <div className="home-place__map" id="home-directions">
            <OfficeMap compact />
          </div>

          <div className="home-place__info">
            <div className="home-place__facts">
              <div className="home-place__fact home-place__fact--address">
                <p className="home-place__fact-label">주소</p>
                <p className="home-place__fact-value">{nap.address}</p>
                <p className="home-place__fact-note">{officeLocation.room}</p>
                <CopyAddressButton className="home-place__copy" />
              </div>

              {nap.representative ? (
                <div className="home-place__fact home-place__fact--footer">
                  <p className="home-place__fact-label">대표자</p>
                  <p className="home-place__fact-value">{nap.representative}</p>
                </div>
              ) : null}

              {nap.businessRegistrationNumber ? (
                <div className="home-place__fact home-place__fact--footer">
                  <p className="home-place__fact-label">사업자등록번호</p>
                  <p className="home-place__fact-value">
                    {nap.businessRegistrationNumber}
                  </p>
                </div>
              ) : null}

              {phone ? (
                <div className="home-place__fact">
                  <p className="home-place__fact-label">전화</p>
                  <a href={getPhoneHref(phone)} className="home-place__phone">
                    {nap.phone}
                  </a>
                </div>
              ) : null}

              <div className="home-place__fact">
                <p className="home-place__fact-label">대중교통</p>
                <p className="home-place__fact-value">{officeLocation.subway}</p>
              </div>

              <div className="home-place__fact">
                <p className="home-place__fact-label">주차</p>
                <p className="home-place__fact-value">{officeLocation.parking}</p>
                <Link href="/location#parking" className="home-place__more">
                  주차 위치 보기
                </Link>
              </div>
            </div>

            <div id="home-hours" className="home-place__hours">
              <p className="home-place__fact-label">운영시간</p>
              <dl className="home-place__hours-grid">
                <div>
                  <dt>평일</dt>
                  {/* 제목이 이미 "평일"이라 값에서는 뺀다(OfficeHoursDetail과 같은 처리) */}
                  <dd>{officeHours.weekday.replace(/^평일\s*/, "")}</dd>
                </div>
                <div>
                  <dt>휴무</dt>
                  <dd>{officeHours.closed}</dd>
                </div>
              </dl>
              {/* 운영시간 안내가 아래 노란 방문 안내와 같은 문장이면 한 번만 보여 준다(예전엔 두 번 나왔다, 2026-11-15) */}
              {officeHours.note !== officeLocation.visitNotice ? (
                <p className="home-place__hours-note">{officeHours.note}</p>
              ) : null}
            </div>

            <div className="home-place__foot">
              <VisitNoticeBanner variant="compact" theme="light" />
              <HomeSectionActionLink
                href="/location"
                label="오시는 길 상세"
                variant="button"
              />
            </div>
          </div>
        </div>
        </div>

        <Disclosure summary="사무소 사진 더 보기" className="mt-4">
          <PageGallery path="/" className="!my-0" />
        </Disclosure>
      </Container>
    </section>
  );
}
