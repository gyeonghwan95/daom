import { getAllContent } from "@/lib/content/loader";
import { consultationCopy } from "@/lib/consultation";
import { lawyerProfileMeta } from "@/lib/lawyer-profile";
import { officeLocation } from "@/lib/office-location";
import { districtProfiles } from "./districts";
import type { LocalLandingConfig, LocalLandingPage } from "@/types/local-landing";
import { getJurisdictionGuide } from "./expansion/builder-expansion";
import {
  busanInheritanceHubReviewedLabel,
  championExtraFaqs,
  championExtraSummaryParagraphs,
  championExtraWhenNeeded,
} from "./inheritance-champion-modules";
import {
  busanInheritanceDeskSection,
  inheritanceConsultGuideSection,
  inheritanceLawChanges2026Section,
} from "./inheritance-owner-sections";
import { getKeywordTopic } from "./keyword-topics";
import { keywordDepthSections } from "./keyword-depth-sections";
import { corporateLegalExtraFaqs } from "./corporate-legal-operations-modules";
import { withRegionLabel } from "./region-label";
import { josa } from "@/lib/korean/josa";

function getRelatedBlogPosts(
  serviceSlug: string,
  limit = 3,
): { href: string; label: string }[] {
  return getAllContent("blog")
    .filter(
      (post) =>
        post.relatedServices?.includes(serviceSlug) ||
        post.area?.includes("부산") ||
        post.area?.includes("해운대"),
    )
    .slice(0, limit)
    .map((post) => ({ href: post.href, label: post.title }));
}

function buildLawyerOpinion(regionLabel: string, title: string): string {
  const topic = withRegionLabel(regionLabel, title);
  return `${lawyerProfileMeta.fullTitle}는 ${lawyerProfileMeta.officeArea}에서 ${topic} 사건을 직접 상담·진행합니다. 등기부·계약서·가족관계를 함께 보며 ‘지금 무엇부터 해야 하는지’를 먼저 정리해 드립니다. 부산 의뢰인께는 관할 등기소·필요 서류·예상 비용을 항목별로 설명하고, 기한이 있는 사건은 우선순위를 표시해 안내합니다.`;
}

function buildDirectionsNote(config: LocalLandingConfig): string {
  const district = districtProfiles[config.regionKey];
  return (
    district?.directionsFromOffice ??
    `다옴법무사사무소는 ${officeLocation.fullAddress}에 있습니다. ${config.regionLabel}에서도 방문하실 수 있으며(동해선 재송역·센텀역 도보 5분), 네이버 예약 후 상담해 주세요.`
  );
}

export function buildKeywordHubPage(
  config: LocalLandingConfig,
): LocalLandingPage | null {
  const key = config.keywordKey ?? config.slug;
  const topic = getKeywordTopic(key);
  if (!topic) return null;

  const district = districtProfiles[config.regionKey];
  if (!district) return null;

  const isRegistryHub = topic.slug === "부산등기법무사";
  const isInheritanceChampion = topic.slug === "부산상속법무사";
  const isCorporateLegalOps = topic.slug === "부산법인법무사";
  const topicTitleWithRegion = withRegionLabel(config.regionLabel, topic.title);

  const consultationCase = isInheritanceChampion
    ? {
        title: "해운대 아파트 상속등기",
        summary:
          "해운대구 아파트 상속인 3명 사건. 협의 내용과 해외 거주 상속인 서류를 확인한 뒤 배우자 명의로 상속등기를 진행했습니다.",
        href: "/services/cases/haeundae-inheritance-registration-case",
      }
    : isRegistryHub
      ? {
          title: "센텀 오피스텔 매매 소유권이전",
          summary:
            "센텀 일대 오피스텔 매매에 따른 소유권이전등기. 등기부·잔금일·취득세 일정을 맞춰 접수했습니다.",
          href: "/services/cases/centum-ownership-transfer-case",
        }
      : isCorporateLegalOps
        ? {
            title: "수영구 법인설립등기 사례",
            summary:
              "수영구 본점 1인 대표 주식회사 설립등기. 정관·자본금·본점 사용 승낙을 확인한 뒤 설립등기를 접수했습니다.",
            href: "/services/cases/suyeong-company-establishment-case",
          }
        : {
            title: `${topicTitleWithRegion} 진행 안내`,
            summary: `${config.regionLabel}에서 ${josa(config.caseAngle ?? topic.caseAngle ?? topic.title, "을/를")} 진행할 때는 필요 서류·기간·비용을 사건 내용에 맞춰 확인합니다.`,
            href: config.relatedCaseSlug ?? topic.relatedCaseSlug
              ? `/services/cases/${config.relatedCaseSlug ?? topic.relatedCaseSlug}`
              : topic.relatedCaseLinks[0]?.href,
          };

  const consultationCases = isInheritanceChampion
    ? [
        consultationCase,
        {
          title: "채무 불명확 한정승인 상담",
          summary:
            "부동산과 예금이 있지만 고인의 대출과 사업 채무도 있던 상속입니다. 재산·채무를 정리해 한정승인 신고서를 내고, 이후 상속등기까지 이어진 사례입니다.",
          href: "/services/cases/dongnae-qualified-acceptance-consultation",
        },
        {
          title: "연제구 가족 전체 상속포기",
          summary:
            "사업 채무를 남기고 돌아가신 부친의 상속을 배우자·자녀 2명이 포기하고, 다음 순위인 고인의 형제 2명까지 순서대로 포기하는 과정을 정리한 예시입니다.",
          href: "/services/cases/yeonje-family-inheritance-renunciation-case",
        },
      ]
    : isRegistryHub
      ? [
          {
            title: "센텀 오피스텔 매매 소유권이전",
            summary:
              "센텀 일대 오피스텔 매매에 따른 소유권이전등기. 등기부·잔금일·취득세 일정을 맞춰 접수했습니다.",
            href: "/services/cases/centum-ownership-transfer-case",
          },
          {
            title: "해운대 아파트 상속등기",
            summary:
              "해운대구 아파트 상속인 3명 사건. 협의 내용과 해외 거주 상속인 서류를 확인한 뒤 배우자 명의로 상속등기를 진행했습니다.",
            href: "/services/cases/haeundae-inheritance-registration-case",
          },
          {
            title: "수영구 주식회사 설립등기",
            summary:
              "수영구 본점 1인 대표 주식회사 설립등기. 정관·자본금·본점 사용 승낙을 확인한 뒤 설립등기를 접수했습니다.",
            href: "/services/cases/suyeong-company-establishment-case",
          },
        ]
      : isCorporateLegalOps
        ? [
            consultationCase,
            {
              title: "연제구 임원변경등기 사례",
              summary:
                "연제구에 본점을 둔 제조업 법인의 대표이사 변경 사건입니다. 의사록과 취임승낙서를 보완해 임원변경등기를 마친 사례입니다.",
              href: "/services/cases/yeonje-director-change-case",
            },
          ]
        : [
            consultationCase,
            {
              title: `${config.regionLabel} 서류 준비`,
              summary: `등기부·계약서를 미리 검토하면 누락 서류와 접수 일정을 맞추기 쉽습니다.`,
            },
            {
              title: `${config.regionLabel} 원격 진행`,
              summary: `카카오톡 상담 후 방문 없이 서류를 받아 진행할 수 있는 사건이 있습니다.`,
              href: consultationCase.href,
            },
          ];

  const summaryParagraphs = isInheritanceChampion
    ? [...topic.summaryParagraphs, ...championExtraSummaryParagraphs]
    : topic.summaryParagraphs;
  const whenNeeded = isInheritanceChampion
    ? championExtraWhenNeeded.length > 0
      ? [...topic.whenNeeded, ...championExtraWhenNeeded]
      : topic.whenNeeded
    : topic.whenNeeded;
  const procedures = topic.procedures;
  const faqs = isInheritanceChampion
    ? [...topic.faqs, ...championExtraFaqs]
    : isCorporateLegalOps
      ? [...topic.faqs, ...corporateLegalExtraFaqs]
      : topic.faqs;

  const corporateLegalExtraLinks = isCorporateLegalOps
    ? [
        { href: "/부산부동산등기", label: "회사 명의 부동산등기 안내" },
        { href: "/부산기업채권관리", label: "미수금·지급명령 신청서류" },
        { href: "/부산법인해산전확인사항", label: "해산 전 확인사항" },
        { href: "/부산사업목적변경등기", label: "사업목적 변경등기" },
      ]
    : [];
  const renunciationOwnerLink =
    config.serviceSlug === "inheritance-renunciation"
      ? [
          {
            href: "/부산상속포기",
            label: "부산 전체 상속포기 기한·후순위 안내",
          },
        ]
      : [];

  const championPrimaryLinks = [
    { href: "/부산상속등기", label: "부산 상속등기 — 서류와 진행 순서" },
    { href: "/부산한정승인", label: "부산 한정승인 — 상속채무가 걱정될 때" },
    { href: "/부산상속포기", label: "부산 상속포기 — 가정법원 신고 기한·후순위" },
    { href: "/부산상속전문법무사", label: "맡길 법무사 선택 기준 — 업무범위·경험" },
    {
      href: "/contact/inquiry?field=inheritance-registration",
      label: "내 상황에 필요한 상속절차 확인",
    },
  ];

  const internalLinks = isInheritanceChampion
    ? championPrimaryLinks
    : [
        ...topic.relatedServiceLinks,
        ...renunciationOwnerLink,
        ...corporateLegalExtraLinks,
        ...topic.relatedFaqLinks,
        ...topic.relatedCaseLinks,
        ...topic.relatedKeywordLinks,
      ];

  const lawyerOpinion = isInheritanceChampion
    ? `${lawyerProfileMeta.fullTitle}는 ${lawyerProfileMeta.officeArea}에서 상속등기·상속포기·한정승인 등 법무사가 수행할 수 있는 상속 관련 절차를 사안에 따라 확인합니다. 등기부·가족관계·채무 자료를 함께 보며 ‘지금 무엇부터 해야 하는지’를 먼저 정리하고, 관할 등기소·가정법원·필요 서류·예상 비용을 항목별로 안내합니다. 작성·검토: ${lawyerProfileMeta.fullTitle}(다옴법무사사무소). 최종확인일 ${busanInheritanceHubReviewedLabel}.`
    : isCorporateLegalOps
      ? `${lawyerProfileMeta.fullTitle}는 해운대·센텀에서 법인설립·임원변경·본점이전 등 법인 등기 사건을 직접 상담·진행합니다. 등기사항증명서와 정관을 함께 보며 무엇을 언제까지 등기해야 하는지 먼저 정리해 드립니다. 관할 등기소·필요 서류·예상 비용을 항목별로 설명하고, 변경이 생긴 날부터 기한이 있는 등기는 우선순위를 표시해 안내합니다.`
    : isRegistryHub
      ? `${lawyerProfileMeta.fullTitle}는 해운대·센텀에서 부동산·상속·법인등기를 직접 상담·진행합니다. 등기 종류가 같아도 등기부 상태에 따라 순서가 달라질 수 있어, 계약서나 현황을 확인한 뒤 지금 필요한 등기부터 안내합니다.`
      : buildLawyerOpinion(config.regionLabel, topic.title);

  const ctaDescription = isInheritanceChampion
    ? "사망일·상속인 구성·부동산·채무 여부를 알려주시면 먼저 확인할 절차를 구분합니다."
    : isCorporateLegalOps
      ? "대표·임원·본점·목적·자본 등 회사에 생긴 변경과 등기부 현황만 남겨 주시면, 필요한 등기와 준비서류부터 확인합니다."
      : isRegistryHub
        ? "등기부, 계약서 또는 현재 상황만 남겨 주시면 먼저 해야 할 등기와 준비서류를 구분합니다. 처음부터 모든 서류를 준비할 필요는 없습니다."
        : consultationCopy.default;

  return {
    slug: config.slug,
    path: `/${config.slug}`,
    pageType: "keyword-hub",
    serviceSlug: topic.serviceSlug,
    title: topic.title,
    h1: topic.h1,
    metaTitle: topic.metaTitle,
    description: topic.metaDescription,
    summaryParagraphs,
    costFactors: topic.costFactors,
    primaryKeywords: topic.primaryKeywords,
    regionLabel: config.regionLabel,
    regionKey: config.regionKey,
    neighborhoods: config.neighborhoods,
    problemStatement: topic.problemStatement,
    whenNeeded,
    jurisdictionGuide: getJurisdictionGuide(config),
    consultationCase,
    consultationCases,
    legalIssues: topic.lawyerNeededCases,
    precautions: topic.precautions,
    procedures,
    documents: topic.documents,
    costGuide: topic.costGuide,
    faqs,
    lawyerOpinion,
    directionsNote: buildDirectionsNote(config),
    ctaDescription,
    extraPageSections: isInheritanceChampion
      ? [
          inheritanceConsultGuideSection,
          {
            title: "지금 어떤 상황인가요?",
            body: "가까운 항목을 고르시면 필요한 서류와 접수 순서를 이어서 안내합니다.",
            items: [
              "재산을 받음 → 상속등기",
              "빚이 걱정 → 상속포기 / 한정승인",
              "재산·채무를 모름 → 조회 후 승인 방식",
              "3개월 경과·임박 → 포기·한정·특별한정 확인",
              "복잡한 가족관계 → 미성년 / 해외 / 연락두절 / 대습",
            ],
            links: [
              { href: "/부산상속등기", label: "부산 상속등기" },
              { href: "/부산상속포기", label: "가정법원 신고(상속포기)" },
              { href: "/부산한정승인", label: "부산 한정승인" },
              { href: "/특별한정승인", label: "특별한정승인" },
            ],
          },
          {
            title: "상속에서 가장 먼저 확인할 3가지",
            body: "등기 서류보다 아래 세 가지를 먼저 맞춥니다.",
            items: [
              "사망일·인지일 — 기한이 있는 절차가 있는지",
              "상속인 구성 — 배우자·자녀·대습",
              "재산 vs 채무 — 등기소인지 가정법원인지",
            ],
            links: [
              { href: "/사망자재산채무조회", label: "재산·채무 조회" },
              { href: "/부모님사망후해야할일", label: "장례 후 해야 할 일 순서" },
              { href: "/고인계좌장례비사용", label: "고인 통장에서 장례비를 썼다면" },
            ],
          },
          {
            // 2026-12-29: 상담 방법과 함께 도입 바로 뒤에 먼저 보인다(answer-first-paths)
            id: "where-and-when",
            lead: true,
            title: "등기소·가정법원·취득세 기한 비교",
            body: "신청하는 곳과 기한이 서로 다릅니다. 상속인이 부산에 산다는 이유만으로 모든 절차가 부산 관할이 되지는 않습니다. 고인이 부산에 살았고 부동산이 서울에 있다면, 상속포기는 부산가정법원에 내고 상속등기는 서울 부동산이라도 부산의 등기소에서 접수할 수 있습니다.",
            table: {
              caption: "상속 절차별 내는 곳·기한·근거",
              columns: [
                { key: "proc", header: "절차" },
                { key: "what", header: "무엇을 하나" },
                { key: "where", header: "내는 곳" },
                { key: "deadline", header: "기한" },
                { key: "law", header: "근거" },
              ],
              rows: [
                {
                  proc: "상속등기",
                  what: "부동산 명의를 상속인에게 옮김",
                  where: "부동산 소재지 등기소가 원칙, 상속·유증 등기는 관할이 아닌 등기소에서도 접수 가능",
                  deadline: "등기 자체의 법정 기한은 없음. 취득세 신고 기한에 맞춰 진행",
                  law: "부동산등기법 제7조의3(2025. 1. 31. 시행)",
                },
                {
                  proc: "상속포기",
                  what: "재산과 빚 모두 물려받지 않음",
                  where: "고인의 마지막 주소지 가정법원(부산이면 부산가정법원)",
                  deadline: "상속이 시작된 것을 안 날부터 3개월",
                  law: "민법 제1019조 제1항, 가사소송법 제44조 제1항 제6호",
                },
                {
                  proc: "한정승인",
                  what: "받은 재산 한도에서만 빚을 갚음",
                  where: "상속포기와 같은 가정법원",
                  deadline: "안 날부터 3개월. 빚이 더 많다는 사실을 중대한 과실 없이 늦게 알았다면 그 사실을 안 날부터 3개월(특별한정승인)",
                  law: "민법 제1019조 제1항·제3항",
                },
                {
                  proc: "상속 취득세",
                  what: "부동산 상속에 대한 세금 신고·납부",
                  where: "부동산 소재지 시·군·구청(위택스 신고 가능)",
                  deadline: "상속개시일이 속한 달의 말일부터 6개월(외국 거주 상속인이 있으면 9개월)",
                  law: "지방세법 제20조 제1항",
                },
              ],
              note: "법령 조문 확인일 2026-12-14. 포기·한정승인의 3개월과 취득세의 6개월은 서로 다른 기한입니다.",
            },
            links: [
              { href: "/부산상속등기", label: "상속등기 상세" },
              { href: "/부산상속포기", label: "가정법원 신고 상세" },
              { href: "/부산한정승인", label: "한정승인 상세" },
              { href: "/부산가정법원상속", label: "부산가정법원 상속 사건 접수" },
              { href: "/상속취득세와등기순서", label: "상속 취득세와 등기 순서" },
            ],
          },
          {
            // 2026-12-25: '부산 상속 법무사' AI 브리핑이 따로 뽑는 두 가지(포기·한정승인 차이, 절차별 서류)가 이 페이지에 없었다.
            title: "상속포기와 한정승인은 무엇이 다른가요?",
            body: "빚을 막는 방법은 같아 보여도 가족에게 남는 결과가 다릅니다. 상속포기를 하면 처음부터 상속인이 아니었던 것이 되고(민법 제1042조), 같은 순위가 모두 포기하면 다음 순위 가족이 상속인이 됩니다. 한정승인은 상속인으로 남아 물려받은 재산 한도에서만 빚을 갚습니다(민법 제1028조). 그래서 상속이 다음 순위로 넘어가지 않지만, 수리된 뒤 채권자 공고와 변제 절차가 남습니다(민법 제1032조).",
            items: [
              "재산이 거의 없고 다음 순위 가족까지 함께 정리할 수 있다 → 상속포기",
              "빚 규모를 모르거나 가족에게 넘어가는 것을 막고 싶다 → 한정승인",
              "한 가족 안에서 한 명은 한정승인, 나머지는 상속포기로 나눠 신고할 수도 있다",
            ],
            links: [
              { href: "/부산상속포기", label: "부산 상속포기 법무사 안내" },
              { href: "/부산한정승인", label: "부산 한정승인 법무사 안내" },
            ],
          },
          {
            title: "절차마다 더 준비하는 서류",
            body: "위 '필요 서류'의 가족관계 서류는 세 절차에 거의 공통으로 들어갑니다. 절차가 정해지면 아래 서류가 더 필요합니다. 발급이 어려운 서류는 상담에서 대신할 방법을 함께 찾습니다.",
            table: {
              caption: "상속등기·상속포기·한정승인별 추가 서류",
              columns: [
                { key: "proc", header: "절차" },
                { key: "docs", header: "더 준비하는 서류" },
                { key: "who", header: "서명·날인하는 사람" },
              ],
              rows: [
                {
                  proc: "상속등기",
                  docs: "상속재산분할협의서(협의로 나눌 때), 취득세 납부 확인 자료, 토지·건축물대장",
                  who: "협의로 나누면 상속인 전원, 법정상속분대로면 협의서 없이 신청",
                },
                {
                  proc: "상속포기",
                  docs: "상속포기 신고서",
                  who: "포기하는 상속인 각자",
                },
                {
                  proc: "한정승인",
                  docs: "한정승인 신고서, 상속재산목록(민법 제1030조 제1항), 예금 잔액·대출 잔액 자료",
                  who: "한정승인하는 상속인 각자",
                },
              ],
            },
            links: [
              { href: "/상속등기필요서류", label: "상속등기 필요서류" },
              { href: "/상속포기필요서류", label: "상속포기 필요서류" },
              { href: "/한정승인필요서류", label: "한정승인 필요서류" },
            ],
          },
          busanInheritanceDeskSection(),
          inheritanceLawChanges2026Section,
          {
            title: "가족관계가 복잡한 경우",
            body: "상속인 가운데 아래에 해당하는 분이 있으면 준비할 서류와 일정이 달라집니다. 상담 첫머리에 알려 주시면 순서를 맞춰 드립니다.",
            items: [
              "미성년 자녀: 협의서를 쓰기 전에 가정법원에서 자녀마다 특별대리인을 선임받습니다(민법 제921조).",
              "해외에 사는 상속인: 협의서와 위임장에 재외공관이나 현지 공증인의 인증을 받아 보냅니다.",
              "연락이 끊긴 상속인: 협의로는 나눌 수 없어, 법정상속분대로 등기하거나 부재자 재산관리인 선임을 검토합니다.",
              "먼저 돌아가신 자녀가 있으면: 그 자녀의 배우자와 손주가 몫을 이어받아 함께 서명합니다(민법 제1001조·제1003조 제2항).",
            ],
            links: [
              { href: "/미성년상속인", label: "미성년 상속인" },
              { href: "/해외거주상속인", label: "해외 거주 상속인" },
              { href: "/부산외국인상속등기", label: "외국 국적 상속인" },
              { href: "/연락두절상속인", label: "연락두절 상속인" },
              { href: "/부산상속전문법무사", label: "맡길 법무사 선택 기준" },
            ],
          },
          {
            title: "법무사에게 맡기면 하는 일, 가족이 직접 하실 일",
            body: "상속을 법무사에게 맡겨도 상속인 본인만 할 수 있는 일이 있습니다. 반대로 법무사가 맡지 않는 일도 미리 알고 계시면 맡길 곳을 정하기 쉽습니다.",
            table: {
              caption: "상속 업무의 역할 나눔",
              columns: [
                { key: "who", header: "누가" },
                { key: "tasks", header: "하는 일" },
              ],
              rows: [
                {
                  who: "안윤정 법무사",
                  tasks: "필요한 절차 판단, 서류 목록 안내, 상속재산분할협의서·상속포기·한정승인 신고서와 상속재산목록 작성, 등기소·가정법원 접수, 보정 대응, 취득세 신고 일정 맞추기, 심판문 수령 뒤 다음 순위 상속인 안내",
                },
                {
                  who: "상속인 본인",
                  tasks: "가족끼리 누가 무엇을 받을지 정하기, 인감증명서 발급, 위임장 서명, 취득세 납부",
                },
                {
                  who: "다른 전문가",
                  tasks: "상속세 신고는 세무사, 상속재산분할심판·유류분 소송 대리는 변호사 업무입니다. 필요하면 처음 상담에서 말씀드립니다",
                },
              ],
            },
          },
          {
            title: "진행에 필요한 기본정보와 비용 변수",
            body: `상담 전에는 사망일·상속인·부동산·채무 여부만 있으면 됩니다. 수임료는 상속인·부동산·포기·한정 병행·해외·미성년에 따라 달라지며 등록면허세·취득세·법원 수수료는 별도입니다. 사무소: ${officeLocation.fullAddress}.`,
            items: [
              "최소 정보: 사망일·가족관계·재산·채무",
              "비용 변수: 상속인 수·부동산 수·병행 절차·해외·미성년",
            ],
          },
        ]
      : isRegistryHub
        ? [
            {
              title: "어떤 등기가 필요하신가요?",
              body: "원인에 따라 준비서류와 순서가 달라집니다. 부산에서 법무사에게 등기를 맡길 때는 아래 유형부터 고르시면 됩니다.",
              items: [
                "매매 잔금 → 소유권이전",
                "부모→자녀 → 증여등기",
                "상속 부동산 → 상속등기",
                "대출 상환 → 근저당말소",
                "회사 변경 → 법인등기",
              ],
              links: [
                { href: "/부산소유권이전등기", label: "소유권이전등기" },
                { href: "/부산상속등기", label: "상속등기" },
                { href: "/부산근저당말소등기", label: "근저당말소" },
                { href: "/부산법인등기", label: "법인등기" },
              ],
            },
          ]
        : (keywordDepthSections[topic.slug]?.sections ?? []),
    relatedBlogHrefs: getRelatedBlogPosts(topic.serviceSlug),
    relatedServiceLinks: internalLinks,
    relatedRegionLinks: [],
  };
}
