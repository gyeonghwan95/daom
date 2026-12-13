export const consultWizardCopy = {
  title: "상담하기",
  reassurance: [
    "업무명을 몰라도 됩니다.",
    "서류가 없어도 됩니다.",
    "한두 줄이면 제가 확인합니다.",
  ],
  step1Title: "어떤 상황인가요?",
  step1Hint: "해당하는 항목을 모두 선택해 주세요. 나중에 바꿔도 됩니다.",
  step1NoteLabel: "한 줄 메모 (선택)",
  step1NoteHint:
    "자세히 쓰지 않으셔도 됩니다. 한 줄이면 제가 확인합니다.",
  step1NotePlaceholder: "예: 지금 상황을 한 줄로 남겨 주세요.",
  step1DocsSummary: "준비된 자료가 있으면 고르기 (없어도 됩니다)",
  step2Title: "연락받을 정보를 알려주세요",
  step2Hint: "있는 것만 선택하시면 됩니다. 없어도 다음으로 진행할 수 있습니다.",
  step2Privacy:
    "남겨주신 내용은 상담 확인과 연락을 위해서만 사용합니다.",
  step3Title: "연락받을 정보를 알려주세요",
  step3Privacy:
    "남겨주신 내용은 상담 확인과 연락을 위해서만 사용합니다.",
  step3Caution:
    "주민등록번호, 계좌 비밀번호, 인증번호 등 민감정보는 작성하지 마세요.",
  nameLabel: "성함 (선택)",
  namePlaceholder: "예: 김OO",
  contactLabel: "전화번호 또는 이메일",
  contactHint: "둘 중 하나만 남겨주셔도 됩니다.",
  /** 선호 연락 방법에 맞춰 바뀌는 연락처 칸(휴대폰에서 맞는 키보드가 뜨도록) */
  contactByPreference: {
    any: {
      label: "전화번호 또는 이메일",
      hint: "전화번호를 적어 주세요. 이메일로 받으시려면 위에서 ‘이메일’을 고르시면 됩니다.",
      placeholder: "예: 010-1234-5678",
    },
    phone: {
      label: "전화번호",
      hint: "통화가 어려우시면 위에서 ‘문자’를 고르셔도 됩니다.",
      placeholder: "예: 010-1234-5678",
    },
    sms: {
      label: "휴대폰 번호",
      hint: "문자로 먼저 안내드립니다.",
      placeholder: "예: 010-1234-5678",
    },
    email: {
      label: "이메일",
      hint: "답장은 이 주소로 보내 드립니다.",
      placeholder: "예: name@example.com",
    },
  },
  prefLabel: "선호 연락 방법",
  timeLabel: "연락하기 편한 시간",
  timeNotice:
    "전화는 평일 09:00–18:00에 드립니다. 이 시간 밖에 남기신 문의는 다음 영업일에 답해 드립니다.",
  consentLabel:
    "문의 확인과 연락을 위한 개인정보 수집·이용에 동의합니다. 개인정보처리방침을 확인하세요. (필수)",
  step4Title: "내용을 확인해 주세요",
  submit: "이 내용으로 상담 신청하기",
  submitting: "보내는 중…",
  next: "다음",
  back: "이전",
  close: "닫기",
  successTitle: "남겨 주셨습니다.",
  successBody:
    "지금 남기신 내용이면 충분합니다. 평일 2시간 내, 야간·주말은 다음 영업일 오전 10시 전에 제가 연락드립니다.",
  reviewAgain: "상담 내용 다시 확인하기",
  callNow: "전화로 바로 문의하기",
  kakaoPhotoHint:
    "등기부·계약서 사진은 카카오톡으로 보내셔도 됩니다. 주민등록번호는 가려 주세요.",
  kakaoContinue: "카카오톡으로 이어가기",
  detailForm: "신청서로 자세히 작성",
  goHome: "홈으로 돌아가기",
  retry: "다시 보내기",
  floatingLabel: "간편 문의",
  mobileLabel: "상담",
  inlineTitle: "내 상황도 상담이 필요한지 확인하기",
  inlineDescription:
    "준비된 서류가 없어도 됩니다. 상황만 남겨 주시면 제가 필요한 순서부터 확인합니다.",
  inlineButton: "간편 문의",
  ctaMidTitle: "준비된 서류가 없어도 문의할 수 있습니다",
  ctaMidBody:
    "어떤 업무인지 몰라도 됩니다. 상황만 남겨 주시면 제가 필요한 순서부터 확인합니다.",
  ctaMidButton: "간편 문의",
} as const;
