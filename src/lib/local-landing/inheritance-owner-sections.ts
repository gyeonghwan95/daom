import type { PageSection } from "@/lib/pageData/types";
import { BUSAN_FAMILY_COURT, BUSAN_REGISTRY_OFFICES } from "@/lib/geo/busan-registry";
import { BUSAN_TAX_DESKS } from "@/lib/geo/busan-tax-desks";
import { getContactInfo } from "@/lib/contact";
import { officeHours, officeLocation } from "@/lib/office-location";

/**
 * /부산상속법무사 본문 아래쪽에 더하는 세 섹션(2026-12-27~28).
 *
 * - 구·군별 접수처: 부동산이 있는 구만 알면 등기소와 취득세 부서를 바로 찾게 한다. 등기소와 부서 이름은 geo 자료 한 곳에서만 관리한다.
 * - 2026년에 바뀐 규정: 돌아가신 날에 따라 적용 여부가 갈리므로 날짜를 함께 적는다. 자세한 설명은 담당 페이지가 맡는다.
 * - 상담 받는 방법: 전화·메신저·방문 가운데 무엇이 맞는지와 미리 적어 둘 것. 법원 무료 상담 시간은 부산가정법원·부산지방법원 누리집 기준.
 *   '부산 상속 법무사' AI 브리핑의 첫 질문이 상담 방법이라 2026-12-29에 도입 바로 뒤로 올렸다(lead).
 *
 * 근거: 부동산등기법 제7조의3, 지방세법 제20조, 민법 제1004조의2·제1008조·제1112조·제1115조(법률 제21454호, 2026-03-17 시행).
 */
export function busanInheritanceDeskSection(): PageSection {
  const offices = Object.values(BUSAN_REGISTRY_OFFICES);
  return {
    title: "부산 구·군별 상속등기 접수처와 취득세 부서",
    body: `상속받은 부동산이 있는 구·군을 찾으시면 등기를 접수하는 곳과 취득세를 신고하는 부서를 바로 확인할 수 있습니다. 상속포기와 한정승인은 구·군과 상관없이 ${BUSAN_FAMILY_COURT.name}(${BUSAN_FAMILY_COURT.address.replace("부산광역시 ", "")}) 한 곳에 냅니다.`,
    table: {
      caption: "부산 등기소별로 맡는 구·군과 상속 취득세 담당 부서",
      columns: [
        { key: "registry", header: "상속등기 접수처" },
        { key: "districts", header: "부동산이 있는 구·군 (취득세 신고 부서)" },
      ],
      // 2026-12-31: 같은 등기소 주소를 구·군마다 되풀이하던 16줄을 등기소별 다섯 줄로 묶는다
      rows: offices.map((office) => ({
        registry: `${office.name} (${office.address.replace("부산광역시 ", "")})`,
        districts: office.districts
          .map((district) => {
            const desk = BUSAN_TAX_DESKS[district];
            if (!desk) throw new Error(`취득세 부서가 없는 구·군: ${district}`);
            return `${district}(${desk.replace(/^\S+청 /, "").replace("(취득세 담당)", "")})`;
          })
          .join(", "),
      })),
      note: "취득세 신고는 위택스로도 할 수 있습니다. 여러 구에 부동산이 있으면 상속등기는 한 등기소에 모아 접수할 수 있습니다(부동산등기법 제7조의3). 부서 이름은 부산시 담당자 조회 기준, 확인일 2026-12-27.",
    },
    links: [
      { href: "/전국상속등기", label: "부동산이 다른 시·도에 있을 때" },
      { href: "/상속등기기간", label: "상속등기에 걸리는 기간" },
    ],
  };
}

export const inheritanceLawChanges2026Section: PageSection = {
  title: "2026년에 바뀐 상속 규정, 우리 가족에게도 적용되나요?",
  body: "돌아가신 날에 따라 적용되는 규정이 다릅니다. 가족끼리 협의서를 쓰기 전에 날짜부터 맞춰 보세요.",
  table: {
    caption: "돌아가신 날로 확인하는 상속 규정 변화",
    columns: [
      { key: "change", header: "바뀐 내용" },
      { key: "date", header: "적용되는 상속" },
      { key: "meaning", header: "협의서·등기에서 달라지는 점" },
    ],
    rows: [
      {
        change: "유류분 부족분을 부동산 지분이 아니라 돈으로 지급(민법 제1115조 제1항)",
        date: "2026년 3월 17일 이후 돌아가신 경우",
        meaning: "한 사람이 집을 받고 다른 형제에게 줄 돈과 지급일을 협의서에 적어 둡니다",
      },
      {
        change: "특별히 부양하거나 재산을 지킨 데 대한 보상으로 받은 재산은 그 기여만큼 특별수익에서 제외(민법 제1008조 단서)",
        date: "2024년 4월 25일 이후 돌아가신 경우",
        meaning: "부모님을 모시고 받은 집이 있다면 간병·부양 자료를 먼저 모읍니다",
      },
      {
        change: "부양 의무를 크게 저버린 상속인은 가정법원이 상속권을 잃게 할 수 있음(민법 제1004조의2)",
        date: "2024년 4월 25일 이후 돌아가신 경우",
        meaning: "선고가 있기 전에는 그 상속인도 협의서에 서명해야 합니다",
      },
      {
        change: "형제자매의 유류분이 없어짐(헌법재판소 위헌 결정)",
        date: "2024년 4월 25일 이후",
        meaning: "재산을 다른 사람에게 모두 남긴 유언이 있어도 형제자매는 유류분을 청구할 수 없습니다",
      },
    ],
    note: "유류분 반환 청구와 상속권 상실 청구의 소송 대리는 변호사 업무입니다. 법령 확인일 2026-12-27.",
  },
  links: [
    { href: "/유류분과상속등기", label: "유류분과 상속등기" },
    { href: "/기여분특별수익", label: "기여분과 특별수익" },
    { href: "/상속순위", label: "상속 순위" },
  ],
};

export const inheritanceConsultGuideSection: PageSection = {
  id: "consult-how",
  lead: true,
  title: "부산 상속 법무사 상담은 어떻게 받나요?",
  body: `상담은 전화나 카카오톡·네이버 톡톡 문의로 시작해 재산과 빚 확인, 필요한 절차와 견적 안내 순서로 진행합니다. 서류를 함께 봐야 하면 방문을 예약하시면 됩니다. 다옴법무사사무소는 ${officeHours.weekday}에 안윤정 법무사가 직접 상담합니다. 고인이 부산에 사셨거나 부산에 부동산이 있으면, 상속인이 다른 지역에 살아도 사무소에 오지 않고 서류를 준비해 접수할 수 있습니다. 표 아래 네 가지를 미리 적어 두시면 첫 통화에서 순서를 바로 말씀드릴 수 있습니다.`,
  items: [
    "돌아가신 날과 그 사실을 안 날: 상속포기·한정승인을 할 수 있는 3개월이 언제 끝나는지 정해집니다.",
    "고인의 마지막 주소: 부산이면 상속포기와 한정승인을 부산가정법원에 냅니다.",
    "고인 통장에서 돈을 찾거나 물건을 판 일: 상속을 받아들인 것으로 볼 수 있어 먼저 말씀해 주셔야 합니다(민법 제1026조 제1호).",
    "유언장이나 가족끼리 이미 쓴 협의서가 있는지: 있으면 나누는 방법과 서명할 사람이 달라집니다.",
  ],
  table: {
    caption: "상담 방법별로 맞는 상황과 준비할 것",
    columns: [
      { key: "how", header: "상담 방법" },
      { key: "when", header: "이럴 때 좋습니다" },
      { key: "prepare", header: "준비할 것" },
    ],
    rows: [
      {
        how: `전화 ${getContactInfo().phone}`,
        when: "3개월 기한이 얼마 남지 않았거나, 무엇부터 할지 바로 묻고 싶을 때",
        prepare: "표 아래 네 가지를 적은 메모",
      },
      {
        how: "카카오톡·네이버 톡톡",
        when: "등기부나 독촉장을 보여 주며 묻고 싶을 때",
        prepare: "주민등록번호를 가린 서류 사진",
      },
      {
        how: `방문(예약제) ${officeLocation.shortAddress.replace("부산광역시 ", "")} ${officeLocation.room}`,
        when: "가족이 함께 듣거나, 모아 둔 서류를 한 번에 보고 싶을 때",
        prepare: "신분증, 가지고 계신 가족관계 서류와 등기부",
      },
      {
        how: "법원 무료 법률상담 (연제구 부산법원종합청사 2층)",
        when: "맡기기 전에 제도가 무엇인지만 짧게 묻고 싶을 때",
        prepare: "평일 10:00~12:00에 방문해 번호표를 받고 순서대로 상담",
      },
    ],
    note: "법원 무료 상담은 부산지방법원이 관내 법무사들의 도움으로 여는 상담입니다(부산지방법원·부산가정법원 안내, 확인일 2026-12-29). 법무사 등록 여부는 대한법무사협회 누리집의 '법무사 검색'에서 이름으로 확인할 수 있습니다.",
  },
  links: [
    { href: "/contact", label: "상담 남기기" },
    { href: "/상속상담전준비서류와비용", label: "상담 전에 준비할 서류와 비용" },
    { href: "/location", label: "오시는 길과 주차" },
  ],
};
