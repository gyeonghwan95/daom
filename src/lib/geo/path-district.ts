/**
 * 페이지 주소로 부산 구·군을 알아낸다 — 사진 속 장소가 페이지 지역·관할과 어긋나지 않게 고르는 데 쓴다(2027-01-01).
 * 본문 사진(article-visuals), 첫 화면 사진(scripts/premium-thumbnails/lead-sources.mjs), 업무 기록 카드(work-records)가 함께 쓴다.
 * 상대 경로·별칭 import를 두지 않는다 — 스크립트에서 바로 불러온다.
 */

export type BusanDistrict =
  | "해운대구" | "기장군" | "수영구" | "남구" | "부산진구" | "연제구" | "동래구" | "금정구"
  | "동구" | "중구" | "영도구" | "서구" | "사하구" | "사상구" | "북구" | "강서구";

/** 민사·경매 등 지방법원 사건의 관할 — 본원·동부지원·서부지원 */
export type BusanCourt = "main" | "dongbu" | "seobu";
/** 부동산등기 관할(src/lib/geo/busan-registry.ts와 같은 기준) */
export type BusanRegistry = "deunggiguk" | "dongbu" | "nambusan" | "seobu" | "bukbusan";

export const DISTRICT_COURT: Record<BusanDistrict, BusanCourt> = {
  해운대구: "dongbu", 기장군: "dongbu", 수영구: "dongbu", 남구: "dongbu",
  서구: "seobu", 사하구: "seobu", 사상구: "seobu", 북구: "seobu", 강서구: "seobu",
  부산진구: "main", 연제구: "main", 동래구: "main", 금정구: "main", 동구: "main", 중구: "main", 영도구: "main",
};

export const DISTRICT_REGISTRY: Record<BusanDistrict, BusanRegistry> = {
  해운대구: "dongbu", 기장군: "dongbu",
  수영구: "nambusan", 남구: "nambusan",
  사하구: "seobu", 강서구: "seobu",
  사상구: "bukbusan", 북구: "bukbusan",
  부산진구: "deunggiguk", 연제구: "deunggiguk", 동래구: "deunggiguk", 금정구: "deunggiguk",
  동구: "deunggiguk", 중구: "deunggiguk", 영도구: "deunggiguk", 서구: "deunggiguk",
};

/** 부산 밖 도시 이름 — '해운대구'의 '대구', '거제동'(연제구)은 뺀다 */
const OTHER_CITY =
  /서울|인천|(?<!해운)대구|광주|대전|세종|경기|수원|용인|성남|고양|일산|화성|오산|안성|(?<!장)안산|안양|평택|천안|청주|전주|제주|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|창원|마산|진해(?!경제)|김해|거제(?!\d?동|역)|통영|밀양|사천|포항|경주|구미|(?<![광수])안동|의성|울산|양산|진주|함양|경산|여주|양평|의왕|과천|청송|영양|강남구|성동구|송파|강동구|울진|영덕/;

/** 구 이름이 직접 나오면 그 구. 짧은 이름(서구·동구·남구·북구·중구)은 앞 글자까지 본다 */
const BY_NAME: [RegExp, BusanDistrict][] = [
  [/해운대구|해운대(?!수영)/, "해운대구"],
  [/기장(?!후)/, "기장군"],
  [/수영구/, "수영구"],
  [/부산진구|(?<![가-힣])진구/, "부산진구"],
  [/연제구/, "연제구"],
  [/동래/, "동래구"],
  [/금정구?/, "금정구"],
  [/영도/, "영도구"],
  [/강서구?/, "강서구"],
  [/사하구?/, "사하구"],
  [/사상(?=구|역|공단|산업|공업|재생)/, "사상구"],
  [/(?<![강가-힣])서구|부산서구/, "서구"],
  [/(?<![가-힣])남구|부산남구/, "남구"],
  [/(?<![가-힣])동구|부산동구/, "동구"],
  [/(?<![가-힣])중구|부산중구/, "중구"],
  [/(?<![가-힣])북구|부산북구/, "북구"],
];

/** 동·역·시설 이름. 다른 말에 우연히 들어가는 이름(중동·우동·좌동·송정·정관 등)은 앞뒤를 묶어 적는다 */
const BY_PLACE: [RegExp, BusanDistrict][] = [
  [/센텀|재송|반여|반송[12]?동|(?:^|부산|\/)(?:우[1-3]?|좌[1-4]?|중[12]?)동|중동역|송정(?:동|역|해수욕장)|벡스코|장산|미포|달맞이|동백섬|해리단|동부지원|마린시티|석대|엘시티|청사포/, "해운대구"],
  [/정관(?:읍|신도시|산업|농공|법무사)|일광|오시리아|동부산|장안읍|철마면|명례|반룡|동남권방사선|장안산업|롯데월드/, "기장군"],
  [/광안|망미|민락|남천|수영(?:역|교차로|강변|동)|F1963|금련산/, "수영구"],
  [/대연|문현|남부산등기소|용호|우암동|감만|용당동|이기대|경성대|오륙도|유엔기념|UN기념|BIFC|국제금융센터|못골|부경대/, "남구"],
  [/서면|개금|가야|양정|전포|부전|연지동|초읍|범천|당감|부암|시민공원|국립부산국악원|동의대|범전동/, "부산진구"],
  [/연산|거제[1-4]?동|거제역|시청역|부산시청|온천천|교대역|부산법원법무사/, "연제구"],
  [/온천[1-3]?동|온천장|사직|명륜|안락|명장|복천|낙민|미남역|수안(?:동|역)|칠산동/, "동래구"],
  [/구서|부곡|장전|남산역|남산동|부산대역|부산대학교역|서[123]?동법무사|노포|범어사|청룡동|금사|금성동|부산대법무사|두구동|두실|(?:^|부산)선동|오륜동|회동동/, "금정구"],
  [/초량|범일|수정[1-5]?동|좌천(?:동|역)|부산역|진역|국제여객|이바구|차이나타운/, "동구"],
  [/남포|광복|보수동|자갈치|중앙동|중앙역|대청|근대역사|용두산|국제시장|깡통시장|대창동|동광동|부평동|신창동|영주동|창선동/, "중구"],
  [/동삼|봉래|청학|신선동|해양박물|태종대|흰여울|남항동|대교동|대평동|영선동/, "영도구"],
  [/송도(?!국제)|남부민|부용동|초장동|토성동|부산대학병원|동대신|서대신|대신동|부민|암남|충무동|아미동|동아대병원|구덕/, "서구"],
  [/하단|다대|괴정|신평|장림|감천|당리|을숙도|구평동|낫개|동매역|현대미술관/, "사하구"],
  [/주례|괘법|모라|엄궁|학장|삼락|덕포|서부(?:시외)?버스터미널|르네시떼|감전동|냉정역|사상법무사|과학기술대학교/, "사상구"],
  [/덕천|화명|구포|만덕|금곡|율리역|북부산등기소/, "북구"],
  [/명지|녹산|에코델타|대저|신호(?:동|산업|산단)|지사(?:동|글로벌|산단|과학)|가덕|구랑동|송정산업|화전산|가락동|(?:^|부산)강동동|국제산업물류|눌차|대항동|동선동|미음|범방동|봉림동|생곡|서부산|서부지원|명동산업|성북동|식만동|신항|연구개발특구|죽동동|죽림동|천성동|화전동/, "강서구"],
];

function decode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** 부산 밖 도시만 다루는 페이지인가(부산과 함께 적힌 주소는 아니다) */
export function isOtherCityPath(path: string): boolean {
  const p = decode(path);
  return OTHER_CITY.test(p) && !/부산/.test(p);
}

export function districtOfPath(path: string): BusanDistrict | null {
  const p = decode(path).replace(/[-_\s]/g, "");
  // '김해에서부산법인본점이전'처럼 다른 도시가 섞이면 부산의 한 구로 단정하지 않는다
  if (OTHER_CITY.test(p)) return null;
  if (/^\/(blog|faq|glossary|media|notices|resources|admin|강의이력)(\/|$)|강의|특강|강사/.test(p)) return null;
  const name = p.split("/").pop() ?? "";
  for (const [re, gu] of BY_NAME) if (re.test(name)) return gu;
  for (const [re, gu] of BY_PLACE) if (re.test(name)) return gu;
  return null;
}

/** 페이지가 다루는 일이 어느 기관으로 가는지 — 사진 속 기관과 맞춰 본다 */
export type PathWork = "family" | "insolvency" | "corporate" | "ship" | "other";

export function workOfPath(path: string): PathWork {
  const p = decode(path).replace(/[-_\s]/g, "");
  if (/상속포기|한정승인|단순승인|가정법원|후견|개명|특별대리인|실종|부재자|검인|renunciation|qualifiedacceptance/.test(p)) return "family";
  if (/개인회생|파산|면책|회생|bankruptcy|rehabilitation/.test(p)) return "insolvency";
  if (/선박/.test(p)) return "ship";
  if (/법인|회사설립|임원|본점|유상증자|(?<!정)감자|증자|목적변경|상호변경|경제자유구역|외국인투자|외투기업/.test(p)) return "corporate";
  return "other";
}

/** 사진 속 장소. hall: 구·군청, court: 법원·지원, registry: 등기소(법인·선박등기는 부산 전역이 등기국) */
export type PhotoPlace =
  | { kind: "hall"; gu: BusanDistrict }
  | { kind: "court"; court: BusanCourt }
  | { kind: "registry"; registry: BusanRegistry }
  | { kind: "family" }
  | { kind: "city"; city: string };

/** 사진 속 장소가 이 페이지의 지역·관할·업무와 어긋나지 않는가 */
export function photoPlaceFits(path: string, place: PhotoPlace): boolean {
  const p = decode(path);
  if (place.kind === "city") return p.includes(place.city);
  if (isOtherCityPath(p)) return false;
  const gu = districtOfPath(p);
  const work = workOfPath(p);
  if (place.kind === "family") return work === "family";
  if (place.kind === "hall") {
    if (!gu) return work !== "family" && work !== "insolvency";
    return gu === place.gu;
  }
  if (place.kind === "court") {
    // 회생법원·가정법원은 거제동 부산법원종합청사 한 곳뿐이다
    if (work === "family" || work === "insolvency") return place.court === "main";
    return !gu || DISTRICT_COURT[gu] === place.court;
  }
  if (work === "family" || work === "insolvency") return false;
  if (work === "corporate" || work === "ship") return place.registry === "deunggiguk";
  return !gu || DISTRICT_REGISTRY[gu] === place.registry;
}
