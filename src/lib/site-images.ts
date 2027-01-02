/**
 * 사이트 이미지 경로 레지스트리 (public/image/ 단일 폴더, 한글 파일명)
 *
 * 실제 사진 교체: public/image/ 아래 동일 파일명으로 덮어쓰기
 */

import {
  pickThumbnailImagePath,
  thumbnailPath,
} from "@/lib/thumbnail-images";
import { encodePublicSrc } from "@/lib/encode-public-src";
import { PORTRAIT_FRONT_PATH, siteFavicon, sitePortrait } from "@/lib/site-images-core";

export { siteFavicon };

export type SiteImageAsset = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** @deprecated 배지 미사용 — 하위 호환용 */
  placeholder?: boolean;
};

function img(
  src: string,
  alt: string,
  width = 1200,
  height = 800,
  placeholder = false,
): SiteImageAsset {
  return {
    // Link preload 헤더 ByteString 오류 방지 — 한글 파일명 percent-encode
    src: encodePublicSrc(src),
    alt,
    width,
    height,
    placeholder,
  };
}

export const SERVICE_SLUGS = [
  "inheritance-registration",
  "inheritance-renunciation",
  "qualified-acceptance",
  "real-estate-registration",
  "ownership-transfer",
  "corporate-registration",
  "company-establishment",
  "director-change",
  "personal-rehabilitation",
  "bankruptcy",
] as const;

export type ServiceSlug = (typeof SERVICE_SLUGS)[number];

/** RSS·빌드 스크립트와 공유하는 평탄화 경로 */
export const imagePaths = {
  logo: "/image/로고.png",
  officeExterior: "/image/사무소-전경.jpg",
  homeTrust: "/image/홈-신뢰안내.png",
  officeNameplate: "/image/사무소-명판.png",
  officeNameplateHorizontal: "/image/사무소-명판가로.jpg",
  officeInterior: "/image/사무소-내부.jpg",
  officeDocuments: "/image/썸네일-사무실_겨울 (4).jpg",
  officeLocationMap: "/image/사무소-위치지도.png",
  locationHeaderMap: "/image/오시는길-지도.png",
  officeDirectionStep1: "/image/사무소-찾아오는길1.png",
  officeDirectionStep2: "/image/사무소-찾아오는길2.png",
  officeParking: "/image/사무소-주차.png",
  officeNameBadge: "/image/사무소-명패.png",
  appointmentCertificate: "/image/위촉장.jpg",
  activityBarAssociationAward: "/image/활동-법무사협회표창.jpg",
  activityYouthBudgetAdvisory: "/image/활동-기획예산처청년자문단위촉.jpg",
  activityYouthBudgetUnboxing: "/image/언론-청년예산-질의.jpg",
  activityYouthBudgetUnboxing2: "/image/활동-청년예산언박싱2.png",
  activityBusanYouthPolicy: "/image/활동-부산청년정책위원.jpg",
  activityHaeundaePolicy: "/image/활동-해운대정책자문.jpg",
  /** 2026.11.16 해운대구 구정정책자문위원회 회의 — 실제 촬영(명패·자료집). 다른 위원 얼굴이 나온 단체 사진은 쓰지 않는다 */
  activityHaeundaePolicyMeeting2026: "/image/활동-해운대구정정책자문위원회-2026회의.jpg",
  activityHaeundaePlan2027: "/image/활동-해운대다움-구상사업-자료.jpg",
  /** 2026.12.11 부산광역시 일자리위원회(부산시청 12층 소회의실2) — 위촉장·현판·회의자료는 다른 사람 얼굴이 없고, 기념사진·회의 사진은 부산시 공식 촬영본 */
  activityBusanJobsCertificate: "/image/활동-부산일자리위원회-위촉장.jpg",
  activityBusanJobsBanner: "/image/활동-부산일자리위원회-현판.jpg",
  activityBusanJobsGroupPhoto: "/image/활동-부산일자리위원회-기념사진.jpg",
  activityBusanJobsMeeting: "/image/활동-부산일자리위원회-회의.jpg",
  activityBusanJobsMaterials: "/image/활동-부산일자리위원회-회의자료.jpg",
  activityPeaceUnification: "/image/활동-민주평통자문.jpg",
  activityCitizenJury: "/image/활동-시민배심원단.jpg",
  activityMou: "/image/활동-명례일반산업단지MOU.png",
  activityLhCollab: "/image/활동-LH부산창경협업.png",
  activityYouthSpace: "/image/활동-해운대청년채움공간강의.jpg",
  activityNagasaki: "/image/활동-나가사키사법서사회.jpg",
  contactConsultationHero: "/image/상담-메인.jpg",
  contactPhoneConsult: "/image/상담-전화.png",
  contactInPersonConsult: "/image/상담-대면.png",
  contactOnSiteConsult: "/image/상담-출장.png",
  pressWeeklyPeople20260804: "/image/상담-메인.jpg",
  pressViva100HaeundaeYouthSpace: "/image/lead/활동-해운대청년채움공간강의.jpg",
  pressKukinewsYouthBudget20260828: "/image/언론-청년예산-질의.jpg",
  pressBusanIlbo20260608: "/image/언론-정기총회-현장.jpg",
  pressKukjeSinmun20260603: "/image/언론-정기총회-현장.jpg",
  pressBeopryulSinmun20260602: "/image/언론-정기총회-현장.jpg",
  pressMbcInterview: "/image/언론-부산MBC-인터뷰.jpg",
  pressTrendHotIssue: "/image/언론-트렌드핫이슈-상담.jpg",
  pressTrendHotIssueInheritance: "/image/언론-상속재산분할협의서.jpg",
  pressTrendHotIssueLecture: "/image/강의-시민도서관1주차.jpg",
  pressTrendHotIssueAppointment: "/image/위촉장.jpg",
  activityTrendHotIssue: "/image/언론-트렌드핫이슈-상담.jpg",
  credentialInfographic: "/image/전문이력_인포그래픽.png",
  activityInfographic: "/image/전문활동_인포그래픽.png",
  stockLegalDocuments: "/image/썸네일-서류등기.jpg",
  stockLegalConsultation: "/image/썸네일-상담협의.jpg",
  stockLegalContract: "/image/썸네일-계약임원.jpg",
  stockLegalOffice: "/image/썸네일-사무실.jpg",
  officeFront: "/image/썸네일-사무실_정면.jpg",
  officeOnPhone: "/image/썸네일-사무실_전화중.jpg",
  busanRegistryOffice: "/image/썸네일-부산지방등기국.jpg",
  stockLegalCourthouse: "/image/썸네일-법원절차.jpg",
  thumbMajorBook: "/image/썸네일-전공책.jpg",
  thumbNotaryBook: "/image/썸네일-법무사책.png",
  thumbCivilLitigationBook: "/image/썸네일-민사소송책.png",
  thumbObject: "/image/썸네일-오브제.jpg",
  thumbDocumentReview: "/image/썸네일-서류확인.jpg",
  thumbEastDistrictCourt: "/image/썸네일-동부지원.jpg",
  thumbEastDistrictCourt2: "/image/썸네일-동부지원2.jpg",
  thumbWestDistrictCourt: "/image/썸네일-서부지원.jpg",
  thumbRegistryOffice: "/image/썸네일-등기소.jpg",
  thumbRegistryOps: "/image/썸네일-등기운영과.jpg",
  thumbCertificateInheritance: "/image/썸네일-등기필증_상속.jpg",
  thumbCertificateTransfer: "/image/썸네일-등기필증_매매증여.jpg",
  thumbCertificateMortgage: "/image/썸네일-등기필증_근저당.jpg",
  thumbDongnaeDistrict: "/image/썸네일-동래구청.jpg",
  thumbSuyeongDistrict: "/image/썸네일-수영구청.jpg",
  thumbYeonjeDistrict: "/image/썸네일-연제구청.jpg",
  thumbGijangDistrict: "/image/썸네일-기장군청.jpg",
  thumbJaesongCenter: "/image/썸네일-재송동행정복지센터.jpg",
  thumbGeumjeongDistrict: "/image/썸네일-금정구청.jpg",
  thumbSahaDistrict: "/image/썸네일-사하구청.jpg",
  thumbComputerWork: "/image/썸네일-컴퓨터.png",
  thumbDrafting: "/image/썸네일-작성중.png",
  thumbPortraitBelow: "/image/썸네일-아래.jpg",
  thumbPortraitFront: PORTRAIT_FRONT_PATH,
  lectureBusanSelfSupportJeonse:
    "/image/강의-부산광역시자립지원전담기관전세사기예방.jpg",
  lectureHousingContractGuide: "/image/강의-주거계약실전가이드.jpg",
  lectureYangsanHighSchool: "/image/강의-양산제일고.jpg",
  lectureFourWeekComplete: "/image/강의-4주완성.png",
  lectureMoneyPropertyDispute: "/image/강의-돈부동산관계분쟁미리막는방법.jpg",
  lectureHaeundaeSuyeongDongnae:
    "/image/강의-해운대수영동래청년전세계약등기부등본.jpg",
  lectureJeonseLegalEducation: "/image/강의-전세사기피하는법률교육특강.jpg",
  lectureYouthMostSoughtJeonse: "/image/강의-부산전세사기청년들이가장많이찾은.jpg",
  lectureYouthJeonsePrevention: "/image/강의-부산법무사의청년전세사기예방특강.jpg",
  lectureOnlineSurvival: "/image/강의-온라인세상에서살아남기.jpg",
  lectureJeonseVaccination: "/image/강의-청년전세사기예방접종.jpg",
  lectureMistakeCrime: "/image/강의-실수로범죄가되는순간들.jpg",
  lectureLawEssential: "/image/강의-법없이도살수없어요.jpg",
  lectureCitizenLibraryWeek1: "/image/강의-시민도서관1주차.jpg",
  lectureCitizenLibraryWeek2: "/image/강의-시민도서관2주차.jpg",
  lectureCitizenLibraryWeek3: "/image/강의-시민도서관3주차.jpg",
  lectureCitizenLibraryWeek4: "/image/강의-시민도서관4주차.jpg",
  lectureChangwonYouthVision: "/image/강의-창원청년비전센터.jpg",
  lectureSelfSupport260724: "/image/강의-자립지원전담기관260724.jpg",
  lectureSelfSupport260916: "/image/강의-자립지원전담기관260916.jpg",
  lectureBSquare260929: "/image/강의-비스퀘어260929.jpg",
  lectureSelfSupport260930: "/image/강의-자립지원전담기관260930.jpg",
  lectureYouthSpace261002: "/image/강의-청년채움공간261002.jpg",
  lectureSelfSupport261030Main: "/image/강의-자립지원전담기관261030-1.jpg",
  lectureSelfSupport261030Second: "/image/강의-자립지원전담기관261030-2.jpg",
  lectureSelfSupport261030Third: "/image/강의-자립지원전담기관261030-3.jpg",
  lectureBusanCentralHigh261130Lecture: "/image/강의-부산중앙고261130-1.jpg",
  lectureBusanCentralHigh261130Hall: "/image/강의-부산중앙고261130-2.jpg",
  lectureBusanCentralHigh261130Portrait: "/image/강의-부산중앙고261130-3.jpg",
  lectureMandukHigh261218Lecture: "/image/강의-만덕고261218-1.jpg",
  lectureMandukHigh261218Hall: "/image/강의-만덕고261218-2.jpg",
  lectureMandukHigh261218Slide: "/image/강의-만덕고261218-3.jpg",
  lectureBusanEducationOffice261229Lecture: "/image/강의-교육청261229-1.jpg",
  lectureBusanEducationOffice261229Registry: "/image/강의-교육청261229-2.jpg",
  lectureBusanEducationOffice261229Room: "/image/강의-교육청261229-3.jpg",
  lectureBusanEducationOffice261229Hall: "/image/강의-교육청261229-4.jpg",
  lectureBusanEducationOffice261229Gate: "/image/강의-교육청261229-5.jpg",
  lectureNamsanHigh261222Lecture: "/image/강의-남산고261222-1.jpg",
  lectureNamsanHigh261222Room: "/image/강의-남산고261222-2.jpg",
  lectureNamsanHigh261222Portrait: "/image/강의-남산고261222-3.jpg",
  lectureNamsanHigh261222Gate: "/image/강의-남산고261222-4.jpg",
  lectureNamsanHigh261222Court: "/image/강의-남산고261222-5.jpg",
  lectureLawEssentialSecond: "/image/강의-법없이도살수없어요-2.jpg",
  lectureLawEssentialThird: "/image/강의-법없이도살수없어요-3.jpg",
  lectureMistakeCrimeSecond: "/image/강의-실수로범죄가되는순간들-2.jpg",
  lectureOnlineSurvivalSecond: "/image/강의-온라인세상에서살아남기-2.jpg",
  lectureOnlineSurvivalThird: "/image/강의-온라인세상에서살아남기-3.jpg",
  lectureYouthJeonsePreventionSecond:
    "/image/강의-부산법무사의청년전세사기예방특강-2.jpg",
  lectureYouthJeonsePreventionThird:
    "/image/강의-부산법무사의청년전세사기예방특강-3.jpg",
  lectureMoneyPropertyDisputeSecond:
    "/image/강의-돈부동산관계분쟁미리막는방법-2.jpg",
  lectureMoneyPropertyDisputeThird:
    "/image/강의-돈부동산관계분쟁미리막는방법-3.jpg",
  lectureHousingContractGuideSecond: "/image/강의-주거계약실전가이드-2.jpg",
  lectureHousingContractGuideThird: "/image/강의-주거계약실전가이드-3.jpg",
  lectureHousingContractGuideFourth: "/image/강의-주거계약실전가이드-4.jpg",
  lectureCitizenLibraryWeek1Second: "/image/강의-시민도서관1주차-2.jpg",
  lectureCitizenLibraryWeek1Third: "/image/강의-시민도서관1주차-3.jpg",
  lectureCitizenLibraryWeek2Second: "/image/강의-시민도서관2주차-2.jpg",
  lectureCitizenLibraryWeek2Third: "/image/강의-시민도서관2주차-3.jpg",
  lectureCitizenLibraryWeek4Second: "/image/강의-시민도서관4주차-2.jpg",
  lectureYouthMostSoughtJeonseSecond:
    "/image/강의-부산전세사기청년들이가장많이찾은-2.jpg",
  lectureYouthMostSoughtJeonseThird:
    "/image/강의-부산전세사기청년들이가장많이찾은-3.jpg",
  lectureChangwonYouthVisionSecond: "/image/강의-창원청년비전센터-2.jpg",
  lectureChangwonYouthVisionThird: "/image/강의-창원청년비전센터-3.jpg",
  lectureStartupLaw260716Room: "/image/강의-청년채움공간창업법률260716-1.jpg",
  lectureStartupLaw260716Lecturer: "/image/강의-청년채움공간창업법률260716-2.jpg",
  lectureStartupLaw260716Side: "/image/강의-청년채움공간창업법률260716-3.jpg",
  lectureSelfSupport260724Second: "/image/강의-자립지원전담기관260724-2.jpg",
  lectureSelfSupport260724Third: "/image/강의-자립지원전담기관260724-3.jpg",
  lectureSelfSupport260916Second: "/image/강의-자립지원전담기관260916-2.jpg",
  lectureSelfSupport260916Third: "/image/강의-자립지원전담기관260916-3.jpg",
  lectureBSquare260929Second: "/image/강의-비스퀘어260929-2.jpg",
  lectureBSquare260929Third: "/image/강의-비스퀘어260929-3.jpg",
  lectureSelfSupport260930Second: "/image/강의-자립지원전담기관260930-2.jpg",
  lectureSelfSupport260930Third: "/image/강의-자립지원전담기관260930-3.jpg",
  lectureYouthSpace261002Second: "/image/강의-청년채움공간261002-2.jpg",
} as const;

const STOCK = imagePaths;

/** 업무안내 — 항목마다 다른 연관 썸네일 */
const serviceImageBySlug: Record<ServiceSlug, string> = {
  "inheritance-registration": thumbnailPath("등기필증_상속"),
  "inheritance-renunciation": thumbnailPath("민사소송책"),
  "qualified-acceptance": thumbnailPath("서류확인"),
  "real-estate-registration": thumbnailPath("등기소"),
  "ownership-transfer": thumbnailPath("등기필증_매매증여"),
  "corporate-registration": thumbnailPath("계약임원"),
  "company-establishment": thumbnailPath("작성중"),
  "director-change": thumbnailPath("컴퓨터"),
  "personal-rehabilitation": thumbnailPath("동부지원"),
  bankruptcy: thumbnailPath("서부지원"),
};

/** 업무사례 — 지역·주제 맞춤, 서로 겹치지 않게 */
const caseImageBySlug: Record<string, string> = {
  "gijang-land-inheritance-case": STOCK.thumbGijangDistrict,
  "haeundae-inheritance-registration-case": STOCK.thumbCertificateInheritance,
  "jaesong-inheritance-renunciation-consultation": STOCK.thumbJaesongCenter,
  "dongnae-qualified-acceptance-consultation": STOCK.thumbDongnaeDistrict,
  "centum-ownership-transfer-case": STOCK.thumbCertificateTransfer,
  "suyeong-company-establishment-case": STOCK.thumbSuyeongDistrict,
  "yeonje-director-change-case": STOCK.thumbYeonjeDistrict,
  "busan-personal-rehabilitation-consultation": STOCK.thumbEastDistrictCourt2,
};

const stockShowcaseImages = [
  STOCK.stockLegalDocuments,
  STOCK.stockLegalConsultation,
  STOCK.stockLegalContract,
  STOCK.stockLegalOffice,
  STOCK.stockLegalCourthouse,
] as const;


export const siteImages = {
  logo: img(imagePaths.logo, "다옴법무사사무소 로고", 400, 120, false),

  seo: {
    defaultOg: img(imagePaths.officeExterior, "다옴법무사사무소", 1200, 630, true),
  },

  home: {
    hero: img(imagePaths.officeExterior, "다옴법무사사무소의 안윤정 법무사", 1200, 900),
    /** 홈 히어로 우측 세로 슬라이드 */
    heroSlides: [
      img(imagePaths.officeNameBadge, "다옴법무사사무소 명패", 1200, 600),
      img(imagePaths.homeTrust, "안윤정 법무사 상담", 1000, 800),
      img(imagePaths.appointmentCertificate, "위원 위촉장", 1200, 800),
      img(imagePaths.officeExterior, "다옴법무사사무소의 안윤정 법무사", 1200, 800),
    ],
    trust: img(imagePaths.homeTrust, "안윤정 법무사 상담", 1000, 800),
    activities: [
      img(
        imagePaths.activityYouthBudgetUnboxing,
        "청년예산 언박싱 2027 질의",
        1440,
        966,
      ),
      img(imagePaths.activityMou, "산업단지 업무협약(MOU)", 800, 600),
      img(imagePaths.activityLhCollab, "공공기관 협업", 800, 600),
      img(imagePaths.activityYouthSpace, "청년 법률 지원", 800, 600),
      img(imagePaths.activityBarAssociationAward, "협회장 표창", 800, 600),
      img(imagePaths.activityBusanYouthPolicy, "정책 자문 활동", 800, 600),
      img(imagePaths.activityNagasaki, "국제 법무 교류", 800, 600),
      img(imagePaths.activityPeaceUnification, "법률 강의", 800, 600),
    ],
    press: stockShowcaseImages.map((src, index) =>
      img(src, `언론 보도 ${index + 1}`, 800, 600),
    ),
  },

  about: {
    profile: img(imagePaths.officeExterior, "안윤정 법무사 프로필", 800, 1000),
    /** 안윤정 법무사 대표 인물 사진 */
    portrait: sitePortrait,
    credentialInfographic: img(
      imagePaths.credentialInfographic,
      "부산 다옴법무사사무소 안윤정 법무사 전문이력 — 주요 이력·자격, 언론·방송 출연, 강의·교육 활동, 수상·위원 위촉, 기업 인증, 상담 연락처",
      1086,
      1448,
      false,
    ),
    activityInfographic: img(
      imagePaths.activityInfographic,
      "안윤정 법무사 전문활동 — 자격 취득 이력과 청년예산 언박싱 2027, 부산 청년정책조정위원회·해운대구 구정정책자문위원회·민주평화통일자문회의 위촉, 대한법무사협회 표창, 나가사키 사법서사회 자매결연 조인식, 주간인물·부산 MBC·서울경제TV 출연",
      1500,
      2100,
      false,
    ),
    nameplate: img(imagePaths.officeNameplate, "안윤정 법무사 명판", 800, 600, false),
    policy: {
      barAssociationAward: img(
        imagePaths.activityBarAssociationAward,
        "대한법무사협회 표창",
        800,
        600,
        false,
      ),
      youthBudgetAdvisory: img(
        imagePaths.activityYouthBudgetAdvisory,
        "기획예산처 청년자문단 위촉",
        800,
        600,
        false,
      ),
      youthBudgetUnboxing: img(
        imagePaths.activityYouthBudgetUnboxing,
        "청년예산 언박싱 2027에서 질의하는 안윤정 법무사",
        1440,
        966,
        false,
      ),
      busanYouthPolicy: img(
        imagePaths.activityBusanYouthPolicy,
        "부산광역시 청년정책조정위원회",
        800,
        600,
        false,
      ),
      haewoondaePolicy: img(
        imagePaths.activityHaeundaePolicy,
        "해운대구 정책자문위원회",
        800,
        600,
        false,
      ),
      haeundaePolicyMeeting2026: img(
        imagePaths.activityHaeundaePolicyMeeting2026,
        "2026년 11월 16일 해운대구 구정정책자문위원회 회의 — '다옴법무사사무소 대표 안윤정' 명패와 회의 자료집",
        1200,
        900,
        false,
      ),
      haeundaePlan2027: img(
        imagePaths.activityHaeundaePlan2027,
        "해운대구 구정정책자문위원회 회의 자료 — 2027년 '해운대다움' 구상사업 지면",
        1200,
        900,
        false,
      ),
      busanJobsCertificate: img(
        imagePaths.activityBusanJobsCertificate,
        "부산광역시 일자리위원회 위원 위촉장 — 다옴법무사사무소 법무사 안윤정, 위촉기간 2026.12.1~2028.11.30",
        1200,
        900,
        false,
      ),
      busanJobsBanner: img(
        imagePaths.activityBusanJobsBanner,
        "2026년 부산광역시 일자리위원회 현판 — 2026.12.11(금) 부산시청 12층 소회의실2",
        1200,
        900,
        false,
      ),
      busanJobsGroupPhoto: img(
        imagePaths.activityBusanJobsGroupPhoto,
        "2026년 부산광역시 일자리위원회 신규 위원 위촉 기념사진",
        1200,
        733,
        false,
      ),
      busanJobsMeeting: img(
        imagePaths.activityBusanJobsMeeting,
        "2026년 부산광역시 일자리위원회 회의 — 민선9기 일자리대책 종합계획(안) 심의",
        1200,
        733,
        false,
      ),
      busanJobsMaterials: img(
        imagePaths.activityBusanJobsMaterials,
        "부산광역시 일자리위원회 심의자료 — 민선9기 부산광역시 일자리대책 종합계획(안)",
        1200,
        900,
        false,
      ),
      peaceUnification: img(
        imagePaths.activityPeaceUnification,
        "민주평화통일자문회의",
        800,
        600,
        false,
      ),
      citizenJury: img(
        imagePaths.activityCitizenJury,
        "부산시민배심원단",
        800,
        600,
        false,
      ),
    },
  },

  office: {
    exterior: img(imagePaths.officeExterior, "안윤정 법무사", 1200, 800),
    nameplate: img(imagePaths.officeNameplate, "다옴법무사사무소 현판", 800, 600),
    map: img(imagePaths.officeLocationMap, "사무소 위치 지도", 1200, 900),
    direction01: img(
      imagePaths.officeDirectionStep1,
      "센텀동로 200 D동 창조관 LAB9호 찾아오시는 길",
      1200,
      900,
    ),
    direction02: img(
      imagePaths.officeDirectionStep2,
      "사무소 입구 안내 (옆문)",
      1200,
      900,
    ),
    parking: img(imagePaths.officeParking, "청년채움공간 주차장 입구", 1200, 900),
    gallery: [
      img(imagePaths.officeNameBadge, "안윤정 법무사 명패", 1200, 800),
      img(imagePaths.officeNameplateHorizontal, "다옴법무사사무소 현판", 800, 600),
      img(
        imagePaths.officeInterior,
        "해운대 청년채움공간 · 사무소가 있는 건물",
        1200,
        900,
      ),
      img(imagePaths.officeDocuments, "서류를 검토하는 안윤정 법무사", 1200, 900),
    ],
  },

  media: {
    community: img(imagePaths.stockLegalOffice, "기업·지역사회 활동", 1200, 800),
    policy: img(imagePaths.officeNameBadge, "정책·표창 활동", 1200, 800),
    education: img(imagePaths.stockLegalConsultation, "법률 강의 활동", 1200, 800),
    gallery: [
      img(imagePaths.stockLegalContract, "활동 사진 1", 1200, 800),
      img(imagePaths.stockLegalCourthouse, "활동 사진 2", 1200, 800),
    ],
  },

  services: {
    cover: img(thumbnailPath("상담협의"), "업무안내", 1400, 600),
  },

  blog: {
    cover: img(thumbnailPath("법무사책"), "법률 정보 블로그", 1400, 600),
    defaultThumb: img(
      pickThumbnailImagePath("blog-default"),
      "블로그 썸네일",
      800,
      500,
    ),
  },

  cases: {
    cover: img(thumbnailPath("등기운영과"), "업무 사례", 1400, 600),
    defaultThumb: img(imagePaths.thumbNotaryBook, "사례 썸네일", 800, 500),
  },

  contact: {
    top: img(imagePaths.contactConsultationHero, "상담 안내", 1400, 600, false),
    phoneConsult: img(imagePaths.contactPhoneConsult, "전화 상담", 800, 600, false),
    inPersonConsult: img(
      imagePaths.contactInPersonConsult,
      "대면 상담",
      800,
      600,
      false,
    ),
    onSiteConsult: img(imagePaths.contactOnSiteConsult, "출장 상담", 800, 600, false),
  },

  press: {
    viva100HaeundaeYouthSpace: img(
      imagePaths.pressViva100HaeundaeYouthSpace,
      "해운대 청년채움공간에서 생활법률을 강의하는 안윤정 법무사",
      1600,
      1067,
    ),
    weeklyPeople260804: img(
      imagePaths.pressWeeklyPeople20260804,
      "사무소에서 상담하는 안윤정 법무사",
      3186,
      2389,
      false,
    ),
    kukinewsYouthBudget260828: img(
      imagePaths.pressKukinewsYouthBudget20260828,
      "청년예산 언박싱 2027에서 질의하는 안윤정 법무사",
      1440,
      966,
      false,
    ),
    mbcInterview260624: img(
      imagePaths.pressMbcInterview,
      "부산 MBC NEWS 촬영에서 이야기하는 안윤정 법무사",
      1440,
      960,
      false,
    ),
    trendHotIssue2609: img(
      imagePaths.pressTrendHotIssue,
      "서울경제TV 촬영 중 의뢰인과 상담하는 안윤정 법무사",
      1440,
      810,
    ),
    trendHotIssueGallery: [
      img(
        imagePaths.pressTrendHotIssueInheritance,
        "상속재산분할협의서",
        1440,
        1875,
      ),
      img(
        imagePaths.pressTrendHotIssueLecture,
        "시민도서관에서 생활법률을 강의하는 안윤정 법무사",
        966,
        725,
      ),
      img(
        imagePaths.pressTrendHotIssueAppointment,
        "해운대구와 민주평화통일자문회의 위촉장",
        4000,
        3000,
      ),
      img(
        imagePaths.pressTrendHotIssue,
        "다옴법무사사무소에서 상담하는 안윤정 법무사",
        1440,
        810,
      ),
    ],
    busanIlbo260608: img(
      imagePaths.pressBusanIlbo20260608,
      "부산지방법무사회 제64회 정기총회 현장",
      1384,
      876,
      false,
    ),
    kukjeSinmun260603: img(
      imagePaths.pressKukjeSinmun20260603,
      "부산지방법무사회 제64회 정기총회 현장",
      1384,
      876,
      false,
    ),
    beopryulSinmun260602: img(
      imagePaths.pressBeopryulSinmun20260602,
      "부산지방법무사회 제64회 정기총회 현장",
      1384,
      876,
      false,
    ),
    cover: img(imagePaths.pressWeeklyPeople20260804, "언론보도", 3186, 2389, false),
  },

  location: {
    header: img(imagePaths.locationHeaderMap, "오시는 길", 1405, 1059),
  },

  faq: {
    cover: img(imagePaths.stockLegalCourthouse, "자주 묻는 질문", 1400, 600),
  },
} as const;

const SERVICE_IMAGE_ALTS: Record<string, string> = {
  "inheritance-registration": "상속등기 업무 안내",
  "inheritance-renunciation": "상속포기 업무 안내",
  "qualified-acceptance": "한정승인 업무 안내",
  "real-estate-registration": "부동산등기 업무 안내",
  "ownership-transfer": "소유권이전등기 업무 안내",
  "corporate-registration": "법인등기 업무 안내",
  "company-establishment": "법인설립 업무 안내",
  "director-change": "임원변경등기 업무 안내",
  "personal-rehabilitation": "개인회생 업무 안내",
  bankruptcy: "개인파산 업무 안내",
  "payment-order": "지급명령·채권회수 업무 안내",
};

function serviceImageAlt(slug: string): string {
  if (SERVICE_IMAGE_ALTS[slug]) return SERVICE_IMAGE_ALTS[slug];
  if (/[A-Za-z]/.test(slug)) return "업무 안내 그림";
  return `${slug} 업무 안내`;
}

export function getServiceImage(slug: string): SiteImageAsset {
  const src =
    serviceImageBySlug[slug as ServiceSlug] ?? pickThumbnailImagePath(slug);
  return img(src, serviceImageAlt(slug), 1200, 700);
}

export function getBlogPostImage(slug: string): SiteImageAsset {
  const src = pickThumbnailImagePath(slug);
  return img(src, "블로그 글 썸네일", 800, 500);
}

export function getCaseImage(slug: string): SiteImageAsset {
  const src = caseImageBySlug[slug] ?? pickThumbnailImagePath(slug);
  return img(src, "업무 사례 썸네일", 800, 500);
}

/** @deprecated siteImages.media 사용 */
export const profileImages = {
  community: siteImages.media.community,
  policy: siteImages.media.policy,
  education: siteImages.media.education,
  work: siteImages.media.gallery[0],
  workAlt: siteImages.media.gallery[1],
} as const;

export const officeImages = {
  map: siteImages.office.map,
  location1: siteImages.office.direction01,
  location2: siteImages.office.direction02,
  parking: siteImages.office.parking,
} as const;
