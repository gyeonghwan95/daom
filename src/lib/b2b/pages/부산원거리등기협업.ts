import type { B2BPageContent } from "../types";
import { VERIFIED_TRUST_ITEMS } from "../options";

export const remoteCollabPageContent: B2BPageContent = {
  slug: "부산원거리등기협업",
  metaTitle: "부산 원거리 등기 협업｜서류 이동·연락 창구·현지 조율",
  metaDescription:
    "원거리에서 부산 등기를 조율할 때 원본 이동·일정·연락 창구를 맞춥니다. 자료와 일정을 확인한 뒤 가능 범위를 안내합니다.",
  h1: "멀리서도 빠지지 않게, 전달과 연락부터 맞춥니다",
  eyebrow: "원거리 등기 협업 · 서류·일정 조율",
  heroIntro:
    "타지역에서 부산 사건을 진행할 때, 원본 이동·파일 규칙·담당자 창구·현지 일정을 먼저 맞춘 뒤 가능 범위를 안내합니다.",
  heroParagraphs: [
    "원거리 협업의 핵심은 속도가 아니라 누락·오전달을 줄이는 것입니다. 초기에는 민감 원본 없이 개요만 보내 주세요.",
    "등기소 방문이 목적인지, 접수·보정까지인지에 따라 안내가 갈립니다. 목적을 알려 주시면 형제 페이지로도 연결합니다.",
  ],
  primaryKeywords: [
    "부산 원거리 등기",
    "원거리 등기 협업",
    "타지역 부산 등기",
    "등기 서류 전달 협업",
    "부산 현지 법무사 원거리",
  ],
  trustItems: [...VERIFIED_TRUST_ITEMS],
  primaryCta: {
    href: "/협업문의?partner=legal-professional&type=local-support",
    label: "원거리 협업 가능 범위 확인",
  },
  secondaryCta: {
    href: "/협업문의?partner=legal-professional&service=delegation",
    label: "복대리와 함께 문의",
  },
  bottomCtaText:
    "소재지, 업무 유형, 서류 전달 예정일, 연락 창구만 알려 주셔도 조율 항목을 안내할 수 있습니다.",
  faqs: [
    {
      question: "퀵·등기우편·방문수령 중 무엇을 쓰나요?",
      answer:
        "서류 종류·일정·보안을 보고 선택합니다. 초기 문의 단계에서 한 방식으로 고정하지 않습니다.",
    },
    {
      question: "파일명 규칙을 정해 주나요?",
      answer:
        "반복 협업이면 사건번호·유형·날짜를 넣는 규칙을 함께 정할 수 있습니다. 단건도 누락 방지를 위해 권장합니다.",
    },
    {
      question: "시차가 있는 연락은 어떻게 하나요?",
      answer:
        "핵심 연락 창구와 대체 연락망을 미리 정합니다. 모든 시각에 즉시 응답을 보장하지는 않습니다.",
    },
    {
      question: "민감서류는 언제 보내나요?",
      answer:
        "가능 범위가 잡힌 뒤, 안내한 채널로만 보냅니다. 메신저 무분별 전송은 권하지 않습니다.",
    },
    {
      question: "여러 건을 한꺼번에 보내도 되나요?",
      answer:
        "목록과 우선순위를 붙여 주시면 검토가 수월합니다. 대량인 경우 집단등기·별도 조율이 필요할 수 있습니다.",
    },
    {
      question: "완료서류는 어디로 돌려주나요?",
      answer:
        "반환 주소·방식·수령인을 사전에 지정합니다. 지정 없이 임의 발송하지 않습니다.",
    },
  ],
  relatedLinks: [
    { href: "/partners", label: "협업 안내" },
    { href: "/협업문의?partner=legal-professional&type=local-support", label: "원거리·현지 지원 문의" },
    { href: "/부산법무사복대리", label: "부산 법무사 복대리" },
    { href: "/부산등기소현지업무", label: "부산 등기소 현지업무" },
    { href: "/부산등기접수협업", label: "부산 등기 접수 협업" },
    { href: "/부산부동산등기복대리", label: "부산 부동산등기 복대리" },
    { href: "/부산법인등기복대리", label: "부산 법인등기 복대리" },
  ],
  sections: [
    {
      id: "audience",
      title: "대상",
      kind: "bullets",
      items: [
        "부산 외 지역에서 부산 관할 사건을 진행하는 법무사·법무법인",
        "본사와 현지 사무소가 떨어져 서류 이동이 잦은 기업 법무팀",
        "한 명의 연락 창구로 전달·접수·완료를 묶고 싶은 경우",
      ],
    },
    {
      id: "when",
      title: "언제 문의할지",
      kind: "bullets",
      items: [
        "원본 발송 전에 전달 방식을 정해야 할 때",
        "접수 희망일과 서류 도착일을 맞춰야 할 때",
        "반복 건의 파일·목록 규칙을 만들고 싶을 때",
      ],
    },
    {
      id: "scope",
      title: "조율 범위",
      kind: "bullets",
      items: [
        "서류 전달·수령·반환 방식",
        "연락 창구·공유 형식",
        "접수·보정·현지 방문과의 일정 연결",
        "완료 결과물 전달",
      ],
      note: "자료와 일정을 확인한 뒤 가능 범위를 안내합니다.",
    },
    {
      id: "checklist",
      title: "원거리 체크리스트",
      kind: "bullets",
      items: [
        "업무 유형과 관할",
        "서류 목록과 원본 여부",
        "발송·도착·접수 희망일",
        "담당자·대체 연락처",
        "완료물 반환지",
      ],
    },
    {
      id: "documents",
      title: "서류 단계",
      kind: "table",
      headers: ["단계", "내용", "주의"],
      rows: [
        ["초기", "개요·일정·목록", "민감 원본 제외"],
        ["검토", "스캔본·체크리스트", "누락·불일치 표시"],
        ["신청", "원본·완성본 전달", "추적번호·수령 확인"],
      ],
    },
    {
      id: "process",
      title: "조율 절차",
      kind: "steps",
      steps: [
        { title: "창구·일정 확정", body: "누가 무엇을 언제 보내는지 정합니다." },
        { title: "자료 검수", body: "도착·목록·누락을 확인합니다." },
        { title: "현지 진행", body: "접수·보정·방문 등 합의 범위를 수행합니다." },
        { title: "반환·마감", body: "완료물을 지정 방식으로 전달합니다." },
      ],
    },
    {
      id: "roles",
      title: "역할",
      kind: "table",
      headers: ["구분", "원거리 측", "부산 현지"],
      rows: [
        ["준비", "신청·첨부 완성", "사전 점검 안내"],
        ["이동", "발송·추적", "수령·보관(합의)"],
        ["진행", "지시·보완", "접수·현지 지원"],
        ["마감", "반환지 지정", "전달·확인"],
      ],
    },
    {
      id: "schedule",
      title: "일정 요인",
      kind: "bullets",
      items: [
        "배송·수령 소요",
        "검수 후 보완 왕복",
        "등기소 일정",
        "반환 배송",
      ],
    },
    {
      id: "estimate",
      title: "견적 요인",
      kind: "bullets",
      items: [
        "건수·왕복 횟수",
        "원본 취급·보관 범위",
        "연계 현지업무 범위",
        "긴급도·대체 일정",
      ],
    },
  ],
};
