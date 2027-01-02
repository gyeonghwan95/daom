import { imagePaths } from "@/lib/site-images";
import type { LectureHistoryEntry } from "@/lib/lectures/types";

/**
 * 검증된 강의·특강 실적만 기재합니다.
 * 출처: lawyer-profile / lawyer-lectures / lawyer-activities / 현장 사진 / RSS(원문 링크만).
 * 네이버 본문·제목을 복제하지 않으며, 미확인 날짜·인원·시간은 비워 둡니다.
 */
export const lectureHistory: LectureHistoryEntry[] = [
  {
    id: "busan-education-office-real-estate-2026-12-29",
    slug: "busan-education-office-real-estate-2026-12-29",
    title: "부산광역시교육청 직원 대상 부동산 생활법률 특강 — 미리 맞는 부동산 예방접종",
    shortTitle: "부산광역시교육청 직원 부동산 특강",
    institution: "부산광역시교육청",
    institutionType: "public",
    date: "2026-12-29",
    year: 2026,
    city: "부산",
    district: "부산진구",
    venue: "부산광역시교육청 별관 중회의실",
    audience: "교육청 직원",
    audiences: ["교육청 직원", "공무원", "직장인"],
    durationMinutes: 90,
    durationLabel: "90분",
    topics: [
      "발령 이사와 전세보증금",
      "등기부등본 읽기",
      "자녀 첫 자취방 계약",
      "내 집 마련 계약금·잔금",
      "부모님 상속과 유언",
      "가족 간 돈거래 기록",
    ],
    lectureCategory: ["기관 맞춤형", "전세사기·주거", "생활법률"],
    format: "교육청 직원 대상 오프라인 특강 (회의실)",
    formatKind: "special-lecture",
    summary:
      "부산광역시교육청 별관 중회의실에서 교육청 직원을 대상으로 90분간 진행한 부동산 생활법률 특강입니다. 같은 사무실에서 일하는 가상의 네 사람 이야기를 따라가며, 발령으로 이사할 때의 전세보증금, 자녀의 첫 자취방, 내 집을 살 때의 계약금과 잔금, 부모님 집의 상속과 유언을 한 번에 다뤘습니다. 계산 문제와 ‘승인·반려’ 결재 미션으로 직원이 직접 판단해 보게 했습니다.",
    objectives: [
      "인사발령으로 이사할 때 전세보증금을 지키는 순서를 익힌다.",
      "등기부등본의 표제부·갑구·을구를 읽고 계약을 멈춰야 할 신호를 찾는다.",
      "자녀의 첫 계약을 도울 때와 부모님 상속을 준비할 때 남겨야 할 기록을 안다.",
    ],
    curriculum: [
      "퀴즈와 손가락 자가진단으로 여는 도입 — 내 보증금, 등기부, 가족 간 돈거래, 부모님 집 점검",
      "첫 번째 이야기, 발령 이사와 전세보증금 — 전세가율, 등기부 읽기, 위험도 계산, 대항력과 임차권등기명령, 인사발령 시 중도 해지 특약",
      "두 번째 이야기, 자녀의 첫 자취방 — 직거래 앱의 가짜 집주인 찾기, 계약 명의, 소유자 본인 계좌 확인, 보태 준 돈의 기록",
      "세 번째 이야기, 내 집 마련 — 계약금 해제와 가계약금, 지역주택조합 확인, 이사 뒤 누수 하자, 잔금일 순서",
      "네 번째 이야기, 부모님의 집 — 치매와 재산 관리, 자필유언장 틀린 곳 찾기, 상속포기·한정승인 3개월, 안심상속, 상속등기",
      "‘승인일까, 반려일까’ 스피드 결재 퀴즈와 체크리스트 10개, 퇴근길에 할 일 4가지",
    ],
    highlights: [
      "등기부등본을 ‘집의 인사기록카드’에 빗대어 표제부는 인적사항, 갑구는 발령 이력, 을구는 대출·보증 기록으로 설명",
      "전세 계약서를 결재 서류처럼 놓고 위험 신호 3개를 찾아 승인·반려를 정하는 미션",
      "내 집·자녀의 집·부모님의 집을 한 시간 반에 이어서 다루고, 단계마다 바로 보낼 수 있는 문자 예시를 제공",
    ],
    frequentlyAskedQuestions: [
      {
        question: "발령이 나서 이사해야 하는데 전세보증금을 못 받았습니다. 주소를 먼저 옮겨도 되나요?",
        answer:
          "보증금을 받기 전에 온 가족이 전출하면 대항력을 잃을 수 있습니다. 가족 중 일부가 그대로 살며 전입을 유지하거나, 계약이 끝난 뒤라면 법원에 임차권등기명령을 신청하고 등기부에 올라온 것을 확인한 다음 이사하는 순서로 안내했습니다(주택임대차보호법 제3조·제3조의3).",
      },
      {
        question: "자녀 자취방은 누구 이름으로 계약하는 것이 좋나요?",
        answer:
          "실제로 살면서 전입신고를 할 자녀 이름으로 계약하는 편이 보증금 보호에 가장 분명합니다. 떨어져 사는 부모 이름으로 계약하면 대항력이나 보증 가입에서 다툼이 생길 수 있습니다. 계약금은 등기부상 소유자 본인 계좌로만 보내도록 안내했습니다.",
      },
      {
        question: "집을 산 뒤 누수를 발견하면 누구에게 말해야 하나요?",
        answer:
          "살 때 몰랐던 하자라면 판 사람에게 책임을 물을 수 있는 경우가 있습니다. 하자를 안 날부터 6개월 안에 권리를 행사해야 하므로(민법 제582조), 발견한 날 사진과 날짜를 남기고 판 사람에게 바로 알리도록 안내했습니다.",
      },
      {
        question: "장례 뒤 부모님 통장에서 돈을 찾아 써도 되나요?",
        answer:
          "빚이 있는지 확인하기 전에는 쓰지 않는 것이 안전합니다. 상속재산을 처분하면 빚까지 모두 물려받은 것으로 볼 수 있어(민법 제1026조) 상속포기가 어려워질 수 있습니다. 안심상속 조회로 재산과 빚을 먼저 확인하고, 상속포기나 한정승인은 3개월 안에 정하도록 안내했습니다.",
      },
    ],
    imageSrc: imagePaths.lectureBusanEducationOffice261229Lecture,
    images: [
      {
        src: imagePaths.lectureBusanEducationOffice261229Lecture,
        alt: "부산광역시교육청 별관 중회의실에서 이사 뒤 발견한 누수 사례를 설명하는 안윤정 법무사",
        caption: "2026년 12월 29일 부산광역시교육청 별관 중회의실",
      },
      {
        src: imagePaths.lectureBusanEducationOffice261229Room,
        alt: "부산광역시교육청 직원들이 회의실에 둘러앉아 부동산 생활법률 특강을 듣는 모습",
        caption: "회의실에 둘러앉아 들은 90분 수업",
      },
      {
        src: imagePaths.lectureBusanEducationOffice261229Registry,
        alt: "부산광역시교육청 직원들에게 등기부등본을 집의 인사기록카드에 빗대어 설명하는 안윤정 법무사",
        caption: "등기부등본을 ‘집의 인사기록카드’로 읽는 시간",
      },
      {
        src: imagePaths.lectureBusanEducationOffice261229Hall,
        alt: "부동산 예방접종 표지 화면을 띄워 둔 부산광역시교육청 별관 중회의실",
        caption: "강의를 시작하기 전 별관 중회의실",
      },
      {
        src: imagePaths.lectureBusanEducationOffice261229Gate,
        alt: "부산광역시교육청 현판이 있는 정문과 본관 건물",
        caption: "부산광역시교육청 정문과 본관",
      },
    ],
    blogUrl: "https://blog.naver.com/law-yoon-91/224538916776",
    relatedLecturePages: [
      "/교직원공무원특강",
      "/부산부동산특강",
      "/공공기관법률교육",
      "/상속특강",
      "/전세사기예방교육",
      "/법률강의",
    ],
    featured: true,
    verified: true,
    verificationNote: "발표자료·현장 사진·2026년 12월 29일 촬영 기록 확인",
    sourceNote:
      "윤정강의/261229_부산시교육청 발표자료·현장 사진(촬영 기록 2026-12-29)·강사 본인 블로그 글(장소·대상·90분). 인원은 확인 자료가 없어 비움. 폴더의 합성 초상·썸네일 이미지는 현장 사진이 아니라 쓰지 않음.",
  },
  {
    id: "namsan-high-school-life-law-2026-12-22",
    slug: "namsan-high-school-life-law-2026-12-22",
    title: "남산고등학교 3학년 생활법률 특강 — 스무 살, 법률 첫걸음",
    shortTitle: "남산고 생활법률 특강",
    institution: "남산고등학교",
    institutionType: "school",
    date: "2026-12-22",
    year: 2026,
    city: "부산",
    district: "금정구",
    venue: "남산고등학교 도서관",
    audience: "고등학교 3학년·예비 대학생",
    audiences: ["고등학생", "고3", "예비 대학생"],
    topics: [
      "성년과 계약",
      "첫 알바 계약",
      "친구 사이 돈거래",
      "SNS·단톡방",
      "고액 알바 함정",
      "명의·통장 빌려주기",
    ],
    lectureCategory: ["학교·진로", "생활법률", "디지털 법률", "청년"],
    format: "고등학교 3학년 대상 오프라인 특강 (도서관)",
    formatKind: "special-lecture",
    summary:
      "남산고등학교 3학년을 대상으로 도서관에서 진행한 생활법률 특강입니다. 졸업을 앞두고 성년이 된 뒤 처음 마주칠 계약, 아르바이트, 친구 사이 돈거래, SNS·단톡방, 고액 알바 제안을 사례와 퀴즈로 풀었습니다. 서명 전에 조건을 읽는 일, 말보다 기록을 남기는 일, 명의와 통장을 넘기지 않는 일을 중심으로 안내했습니다.",
    objectives: [
      "성년이 된 뒤 계약과 서명의 책임이 본인에게 있다는 점을 이해한다.",
      "첫 알바, 돈거래, SNS에서 남겨야 할 기록과 확인 순서를 익힌다.",
      "쉽고 돈이 많이 되는 제안과 명의·통장 대여 부탁을 구별한다.",
    ],
    curriculum: [
      "OX 퀴즈로 시작하는 성년 이후의 계약·SNS·통장 대여 위험 진단",
      "성년과 계약, 서명 전에 볼 조건, 명의·신분증·인증번호를 넘기는 위험",
      "첫 알바에서 근로계약서, 시급, 주휴수당, 임금을 받지 못했을 때 확인할 순서",
      "친구 사이 돈거래에서 차용 기록, 돌려받는 절차, 돈을 받으려다 문제가 되는 말",
      "SNS·단톡방의 명예훼손·모욕, 녹음, 딥페이크와 게시 전 확인",
      "현금 전달·통장 대여·휴대폰 개통처럼 알바로 포장된 제안과, 문제가 생겼을 때 도움받을 곳",
    ],
    highlights: [
      "도서관 수업에서 표지 화면 ‘스무 살, 법률 첫걸음’으로 시작해 사례와 퀴즈로 진행",
      "‘말보다 기록’, ‘서명 전 조건’, ‘쉬운 돈은 없다’ 세 문장으로 정리",
      "계약서·대화·송금 메모를 남기고, 명의·통장·얼굴은 빌려주지 않는다는 점을 반복",
    ],
    frequentlyAskedQuestions: [
      {
        question: "성인이 되면 계약에서 무엇이 달라지나요?",
        answer:
          "교육에서는 성년이 되면 계약과 서명의 책임이 본인에게 넘어간다는 점을 안내했습니다. 그래서 서명하기 전에 총액, 기간, 해지 방법을 읽고, 읽지 않은 계약에는 서명하지 말라고 설명했습니다.",
      },
      {
        question: "친구에게 돈을 빌려줄 때 무엇을 남겨야 하나요?",
        answer:
          "말보다 기록을 남기라고 안내했습니다. 송금 메모와 대화로 약속한 내용을 남겨 두고, 보증을 서거나 이름을 빌려주는 일은 하지 말라고 설명했습니다. 돈을 돌려받으려다 단톡방에 폭로하거나 겁을 주는 말을 하면 오히려 문제가 될 수 있다는 점도 다뤘습니다.",
      },
      {
        question: "통장이나 체크카드를 빌려 달라는 부탁은 어떻게 보나요?",
        answer:
          "내 통장과 체크카드, 유심, 신분증은 빌려주는 것이 아니라 넘기는 것에 가깝다고 설명했습니다. 쉽고 짧게 끝나며 돈을 많이 준다는 제안은 알바가 아니라 범죄에 쓰일 수 있으니, 문제가 생기면 혼자 해결하지 말고 도움을 요청하라고 안내했습니다.",
      },
    ],
    imageSrc: imagePaths.lectureNamsanHigh261222Lecture,
    images: [
      {
        src: imagePaths.lectureNamsanHigh261222Lecture,
        alt: "남산고등학교 도서관에서 3학년 학생들에게 스무 살 법률 첫걸음을 강의하는 안윤정 법무사",
        caption: "2026년 12월 22일 남산고등학교 도서관",
      },
      {
        src: imagePaths.lectureNamsanHigh261222Room,
        alt: "남산고등학교 도서관에서 생활법률 특강을 듣는 3학년 학생들과 강의하는 안윤정 법무사",
        caption: "도서관에서 이어진 생활법률 특강",
      },
      {
        src: imagePaths.lectureNamsanHigh261222Portrait,
        alt: "남산고등학교 운동장에서 학교 건물 앞에 선 안윤정 법무사",
        caption: "남산고등학교 운동장",
      },
      {
        src: imagePaths.lectureNamsanHigh261222Gate,
        alt: "남산고등학교 정문과 교명이 보이는 학교 입구",
        caption: "남산고등학교 정문",
      },
      {
        src: imagePaths.lectureNamsanHigh261222Court,
        alt: "남산고등학교 교명이 보이는 운동장과 본관",
        caption: "남산고등학교 운동장과 본관",
      },
    ],
    relatedLecturePages: [
      "/학교법률교육",
      "/부산청소년법률교육",
      "/디지털법률교육",
      "/청년생활법률특강",
      "/법률강의",
    ],
    featured: true,
    verified: true,
    verificationNote: "발표자료·현장 사진·2026년 12월 22일 촬영 기록 확인",
    sourceNote:
      "윤정강의/261222_남산고등학교_기초법률교육 발표자료·현장 사진. 정문·운동장 사진 촬영 기록 2026-12-22. 인원·강의 시간은 확인 자료가 없어 비움.",
  },
  {
    id: "manduk-high-school-real-estate-2026-12-18",
    slug: "manduk-high-school-real-estate-2026-12-18",
    title: "만덕고등학교 3학년 부동산 기초역량 강화교육 — 미리 맞는 부동산 예방접종",
    shortTitle: "만덕고 부동산 기초역량 강화교육",
    institution: "만덕고등학교",
    institutionType: "school",
    date: "2026-12-18",
    year: 2026,
    city: "부산",
    district: "북구",
    venue: "만덕고등학교 중강당",
    audience: "고등학교 3학년·예비 대학생",
    audiences: ["고등학생", "고3", "예비 대학생"],
    participantCount: 171,
    durationMinutes: 110,
    durationLabel: "110분 (10:50~12:40)",
    topics: [
      "첫 자취·첫 집 계약",
      "등기부등본 읽기",
      "전세사기 예방",
      "월세·관리비·중개보수",
      "미성년자 계약",
      "전입신고·확정일자",
      "청년 주거 지원",
    ],
    lectureCategory: ["학교·진로", "전세사기·주거", "청년", "기관 맞춤형"],
    format: "고등학교 3학년 대상 오프라인 교육 (중강당)",
    formatKind: "special-lecture",
    summary:
      "만덕고등학교 3학년 171명을 대상으로 중강당에서 진행한 부동산 기초역량 강화교육입니다. 졸업 뒤 처음 구하게 될 자취방·첫 집을 가정해, 기숙사 탈락 후 급하게 방을 구하는 상황부터 앱 매물·미끼매물 구별, 중개보수 계산, 등기부등본 읽기, 계약서 확인 7가지, 입주 당일 전입신고와 확정일자, 살면서 겪는 수리·월세 인상·보증금 반환, 청년 주거 지원까지 OX 퀴즈와 계산 실습으로 풀었습니다.",
    objectives: [
      "스무 살 첫 계약에서 보증금과 일상을 지키는 순서를 익힌다.",
      "등기부등본의 표제부·갑구·을구를 직접 읽고 위험 신호를 찾는다.",
      "문제가 생겼을 때 도움받을 곳과 청년 주거 지원 제도를 안다.",
    ],
    curriculum: [
      "OX 퀴즈 4문항으로 시작하는 첫 계약 위험 진단 (가계약금·미성년자 계약·계약서 원본·전입신고)",
      "스무 살의 주거 선택지와 월세·관리비·중개보수 계산 실습, 앱 매물 읽는 법과 미끼매물 구별",
      "집 보러 갈 때의 안전 수칙, 공인중개사 확인, 계약 전 서류 6가지",
      "등기부등본 열람법과 표제부·갑구·을구 읽기, 깡통전세 위험도 계산, 위험 신호 찾기 실전 미션",
      "계약서 확인 7가지와 특약사항, 잔금·입주 첫날 체크리스트, 전입신고·확정일자·대항력",
      "살면서 겪는 수리 책임·계약갱신·중도 퇴실·보증금 반환, 전세보증금 반환보증과 월세 세액공제",
      "보증금이 위험할 때의 대응 순서, 도움받을 곳, 경매 배당 순서, 청년 주거 지원 제도",
    ],
    highlights: [
      "퀴즈·계산·사례 게임으로 구성해 110분 동안 171명이 참여하는 중강당 수업",
      "'등기부등본은 집의 생활기록부'처럼 고등학생 눈높이의 비유 사용",
      "교육 뒤 집에서 해 볼 미션 4가지와 안전 계약 체크리스트 10개 제공",
    ],
    frequentlyAskedQuestions: [
      {
        question: "미성년자가 부모님 몰래 원룸 계약을 하면 어떻게 되나요?",
        answer:
          "만 19세 미만이 법정대리인(부모님 등)의 동의 없이 한 계약은 취소할 수 있는 경우가 있습니다(민법 제5조). 다만 예외가 있어, 교육에서는 졸업 전 계약은 보호자와 함께 하고 만 19세가 되면 모든 계약의 책임이 본인에게 있다는 점을 안내했습니다.",
      },
      {
        question: "가계약금을 보냈는데 계약이 깨지면 돌려받을 수 있나요?",
        answer:
          "약속한 내용에 따라 다르지만 돌려받기 어려운 경우가 많습니다. 그래서 보내기 전에 조건을 문자로 남기고, 등기부상 소유자 본인 계좌로만 보내라고 안내했습니다.",
      },
      {
        question: "월세가 싼 방과 관리비가 비싼 방 중 어느 쪽이 더 저렴한가요?",
        answer:
          "월세와 관리비를 합쳐 비교해야 합니다. 예를 들어 월세 40만 원·관리비 25만 원(65만 원)인 방보다 월세 55만 원·관리비 7만 원(62만 원)인 방이 오히려 저렴할 수 있다는 계산 실습을 했습니다.",
      },
    ],
    imageSrc: imagePaths.lectureMandukHigh261218Lecture,
    images: [
      {
        src: imagePaths.lectureMandukHigh261218Lecture,
        alt: "만덕고등학교 중강당에서 3학년 학생들에게 집 보러 갈 때 체크리스트를 강의하는 안윤정 법무사",
        caption: "2026년 12월 18일 만덕고등학교 중강당",
      },
      {
        src: imagePaths.lectureMandukHigh261218Hall,
        alt: "만덕고등학교 3학년 학생 171명이 부동산 기초역량 강화교육을 듣는 중강당",
        caption: "3학년 171명이 함께한 110분 교육",
      },
      {
        src: imagePaths.lectureMandukHigh261218Slide,
        alt: "만덕고등학교 중강당에서 생애 첫 집 계약서를 주제로 강의를 시작하는 안윤정 법무사",
        caption: "첫 집 계약 전에 미리 알아 둘 내용",
      },
    ],
    relatedLecturePages: [
      "/학교법률교육",
      "/부산고등학교부동산특강",
      "/전세사기예방교육",
      "/법률강의",
    ],
    featured: true,
    verified: true,
    verificationNote: "학교 강의 일정표·발표자료·현장 사진 확인",
    sourceNote: "윤정강의/261218_만덕고등학교_부동산기초역량강화교육 일정.txt·발표자료·현장 사진",
  },
  {
    id: "busan-central-high-school-real-estate-2026-11-30",
    slug: "busan-central-high-school-real-estate-2026-11-30",
    title: "부산중앙고등학교 3학년 부동산 기초역량 강화교육 — 미리 맞는 부동산 예방접종",
    shortTitle: "부산중앙고 부동산 기초역량 강화교육",
    institution: "부산중앙고등학교",
    institutionType: "school",
    date: "2026-11-30",
    year: 2026,
    city: "부산",
    venue: "부산중앙고등학교 시청각실",
    audience: "고등학교 3학년·예비 대학생",
    audiences: ["고등학생", "고3", "예비 대학생"],
    participantCount: 120,
    durationMinutes: 90,
    durationLabel: "90분 (10:00~11:30)",
    topics: [
      "첫 자취·첫 집 계약",
      "등기부등본 읽기",
      "전세사기 예방",
      "월세·관리비·중개보수",
      "미성년자 계약",
      "전입신고·확정일자",
      "청년 주거 지원",
    ],
    lectureCategory: ["학교·진로", "전세사기·주거", "청년", "기관 맞춤형"],
    format: "고등학교 3학년 대상 오프라인 교육 (시청각실)",
    formatKind: "special-lecture",
    summary:
      "부산중앙고등학교 3학년 약 120명을 대상으로 진행한 부동산 기초역량 강화교육입니다. 졸업 뒤 처음 구하게 될 자취방·첫 집을 가정해, 기숙사 탈락 후 급하게 방을 구하는 상황부터 앱 매물·미끼매물 구별, 중개보수 계산, 등기부등본 읽기, 계약서 확인 7가지, 입주 당일 전입신고와 확정일자, 살면서 겪는 수리·월세 인상·보증금 반환, 청년 주거 지원까지 OX 퀴즈와 계산 실습으로 풀었습니다.",
    objectives: [
      "스무 살 첫 계약에서 보증금과 일상을 지키는 순서를 익힌다.",
      "등기부등본의 표제부·갑구·을구를 직접 읽고 위험 신호를 찾는다.",
      "문제가 생겼을 때 도움받을 곳과 청년 주거 지원 제도를 안다.",
    ],
    curriculum: [
      "OX 퀴즈 4문항으로 시작하는 첫 계약 위험 진단 (가계약금·미성년자 계약·계약서 원본·전입신고)",
      "스무 살의 주거 선택지와 월세·관리비·중개보수 계산 실습, 앱 매물 읽는 법과 미끼매물 구별",
      "집 보러 갈 때의 안전 수칙, 공인중개사 확인, 계약 전 서류 6가지",
      "등기부등본 열람법과 표제부·갑구·을구 읽기, 깡통전세 위험도 계산, 위험 신호 찾기 실전 미션",
      "계약서 확인 7가지와 특약사항, 잔금·입주 첫날 체크리스트, 전입신고·확정일자·대항력",
      "살면서 겪는 수리 책임·계약갱신·중도 퇴실·보증금 반환, 전세보증금 반환보증과 월세 세액공제",
      "보증금이 위험할 때의 대응 순서, 도움받을 곳, 경매 배당 순서, 청년 주거 지원 제도",
    ],
    highlights: [
      "퀴즈·계산·사례 게임으로 구성해 90분 동안 120명이 참여하는 수업",
      "'등기부등본은 집의 생활기록부'처럼 고등학생 눈높이의 비유 사용",
      "교육 뒤 집에서 해 볼 미션 4가지와 안전 계약 체크리스트 10개 제공",
    ],
    frequentlyAskedQuestions: [
      {
        question: "미성년자가 부모님 몰래 원룸 계약을 하면 어떻게 되나요?",
        answer:
          "만 19세 미만이 법정대리인(부모님 등)의 동의 없이 한 계약은 취소할 수 있는 경우가 있습니다(민법 제5조). 다만 예외가 있어, 교육에서는 졸업 전 계약은 보호자와 함께 하고 만 19세가 되면 모든 계약의 책임이 본인에게 있다는 점을 안내했습니다.",
      },
      {
        question: "가계약금을 보냈는데 계약이 깨지면 돌려받을 수 있나요?",
        answer:
          "약속한 내용에 따라 다르지만 돌려받기 어려운 경우가 많습니다. 그래서 보내기 전에 조건을 문자로 남기고, 등기부상 소유자 본인 계좌로만 보내라고 안내했습니다.",
      },
      {
        question: "월세가 싼 방과 관리비가 비싼 방 중 어느 쪽이 더 저렴한가요?",
        answer:
          "월세와 관리비를 합쳐 비교해야 합니다. 예를 들어 월세 40만 원·관리비 25만 원(65만 원)인 방보다 월세 55만 원·관리비 7만 원(62만 원)인 방이 오히려 저렴할 수 있다는 계산 실습을 했습니다.",
      },
    ],
    imageSrc: imagePaths.lectureBusanCentralHigh261130Lecture,
    images: [
      {
        src: imagePaths.lectureBusanCentralHigh261130Lecture,
        alt: "부산중앙고등학교 시청각실에서 3학년 학생들에게 첫 집 계약을 강의하는 안윤정 법무사",
        caption: "2026년 11월 30일 부산중앙고등학교 시청각실",
      },
      {
        src: imagePaths.lectureBusanCentralHigh261130Hall,
        alt: "부산중앙고등학교 3학년 학생 약 120명이 부동산 기초역량 강화교육을 듣는 시청각실",
        caption: "3학년 약 120명이 함께한 90분 교육",
      },
      {
        src: imagePaths.lectureBusanCentralHigh261130Portrait,
        alt: "부산중앙고등학교 부동산 기초역량 강화교육을 마치고 연단 옆에 선 안윤정 법무사",
        caption: "강의를 마치고",
      },
    ],
    relatedLecturePages: [
      "/학교법률교육",
      "/부산고등학교부동산특강",
      "/전세사기예방교육",
      "/법률강의",
    ],
    featured: true,
    verified: true,
    verificationNote: "학교 강의 일정표·발표자료·현장 사진 확인",
    sourceNote: "윤정강의/261130_부산중앙고등학교_부동산기초역량강화교육 일정.txt·발표자료·현장 사진",
  },
  {
    id: "busan-self-support-jeonse-survival-2026-10-30",
    slug: "busan-self-support-jeonse-survival-2026-10-30",
    title: "부산광역시 자립지원전담기관 전세사기 예방 교육 — 전세, 믿었다가 집도 돈도 잃는다 청년 필수 생존법",
    shortTitle: "자립지원전담기관 전세사기 예방 생존법",
    institution: "부산광역시 자립지원전담기관",
    institutionType: "welfare",
    date: "2026-10-30",
    year: 2026,
    city: "부산",
    audience: "자립준비청년",
    audiences: ["자립준비청년", "청년"],
    durationMinutes: 120,
    durationLabel: "120분 (14:00~16:00)",
    topics: [
      "전세사기 예방",
      "등기부등본 분석",
      "전입신고·확정일자",
      "대항력·우선변제권",
      "경매 배당 순위",
      "깡통전세",
      "임차권등기명령",
    ],
    lectureCategory: ["전세사기·주거", "청년", "기관 맞춤형"],
    format: "자립준비청년 대상 오프라인 교육 (2시간)",
    formatKind: "special-lecture",
    summary:
      "자립준비청년을 대상으로 전세 계약 전 확인해야 할 것들을 2시간 동안 퀴즈와 사례로 풀어낸 교육입니다. 정상 계약서와 사기 계약서 비교, 등기부등본 갑구·을구에서 위험 신호를 찾는 법, 전입신고와 확정일자(대항력·우선변제권), 경매 배당 순위와 최우선변제, 피해가 생겼을 때의 긴급 조치와 지원 제도까지 다뤘습니다.",
    objectives: [
      "전·월세 계약의 구조와 필수 법적 절차를 이해해 안전한 주거를 선택한다.",
      "등기부등본 분석과 전입신고·확정일자로 전세사기를 사전에 예방하는 실무 능력을 익힌다.",
      "피해가 생겼을 때 법적·행정적 대응 방법으로 보증금을 지키고 회수하는 방법을 안다.",
    ],
    curriculum: [
      "오프닝: 전세사기 피해 사례와 통계, 청년 위험 인식 O·X 퀴즈",
      "전·월세 계약 구조와 계약서 핵심 조항, 정상 계약서와 사기 계약서 비교, 특약사항",
      "등기부등본 보는 법: 표제부·갑구(가압류·압류·가등기·경매개시결정)·을구(근저당·전세권·임차권)",
      "전입신고·확정일자와 대항력·우선변제권, 주택임대차 신고제",
      "전세사기 예방 체크리스트, 청년 주거 계약 실수 TOP 5, 깡통전세 위험 신호",
      "사후 대처: 내용증명·임차권등기명령·보증금반환 소송·지원 제도, 경매·배당 순위와 최우선변제",
      "실전 모의 시나리오: 가상 매물 분석 토론과 위험 요소 찾기 게임",
    ],
    highlights: [
      "O·X 퀴즈와 가상 매물 토론으로 직접 판단해 보는 참여형 구성",
      "정상 계약서와 사기 계약서를 나란히 비교",
      "피해가 생겼을 때 순서대로 따라 할 수 있는 대응 단계 안내",
    ],
    frequentlyAskedQuestions: [
      {
        question: "계약한 집에 경매가 진행되면 전세금은 안전한가요?",
        answer:
          "안전하다고 할 수 없습니다. 근저당이 많으면 경매에서 보증금이 먼저 변제되지 못할 수 있어, 교육에서는 계약 전 등기부등본으로 집주인과 근저당 금액을 확인하는 것을 첫 번째 순서로 안내했습니다.",
      },
      {
        question: "확정일자를 받지 않아도 되는 경우가 있나요?",
        answer:
          "2021년 6월부터 시행된 주택임대차 신고제에 따라 임대차계약을 신고하면 확정일자를 받은 것으로 보는 제도를 안내했습니다. 신고 대상과 방법은 지자체 안내를 함께 확인해야 합니다.",
      },
      {
        question: "보증금을 못 받고 퇴거해야 한다면 어떻게 하나요?",
        answer:
          "임차권등기명령을 신청해 두면 이사를 나가더라도 대항력과 우선변제권을 유지할 수 있다는 점을 퀴즈로 다뤘습니다. 신청 전에는 내용증명으로 반환 요청 기록을 남기도록 안내했습니다.",
      },
    ],
    imageSrc: imagePaths.lectureSelfSupport261030Main,
    images: [
      {
        src: imagePaths.lectureSelfSupport261030Main,
        alt: "부산광역시 자립지원전담기관에서 전세 경매 O·X 퀴즈를 진행하는 안윤정 법무사",
        caption: "2026년 10월 30일 전세사기 예방 교육 — O·X 퀴즈",
      },
      {
        src: imagePaths.lectureSelfSupport261030Second,
        alt: "부산광역시 자립지원전담기관 청년들과 전세 계약 위험 질문을 함께 푸는 교육 현장",
      },
      {
        src: imagePaths.lectureSelfSupport261030Third,
        alt: "부산광역시 자립지원전담기관 전세사기 예방 교육 2시간 현장",
      },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "강의계획서·발표자료·현장 사진 확인",
    sourceNote: "윤정강의/261030_부산시자립지원전담기관_전세사기 강의계획서·발표자료·현장 사진",
  },
  {
    id: "haeundae-youth-space-jeonse-2026-10-02",
    slug: "haeundae-youth-space-jeonse-2026-10-02",
    title: "해운대청년채움공간 청년 전·월세 계약 생존법 특강",
    shortTitle: "청년 전·월세 계약 생존법",
    institution: "해운대청년채움공간",
    institutionType: "youth-center",
    date: "2026-10-02",
    year: 2026,
    city: "부산",
    district: "해운대구",
    audience: "청년",
    audiences: ["청년"],
    topics: ["전·월세 계약", "전세사기 예방", "등기부등본 확인", "보증금 보호"],
    lectureCategory: ["전세사기·주거", "청년", "기관 맞춤형"],
    format: "청년 대상 오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "해운대청년채움공간에서 청년을 대상으로 전·월세 계약의 기본 구조와 보증금 보호를 설명한 강의입니다. 계약 전 등기부등본과 임대인 확인, 계약서 점검, 입주 후 전입신고와 확정일자를 다뤘습니다.",
    curriculum: [
      "계약 전 임대인·등기부등본과 선순위 권리 확인",
      "계약서의 보증금·특약사항 점검",
      "전입신고·확정일자와 보증금 보호 절차",
    ],
    imageSrc: imagePaths.lectureYouthSpace261002,
    images: [
      { src: imagePaths.lectureYouthSpace261002, alt: "해운대청년채움공간 2026년 10월 2일 전·월세 계약 강의 현장" },
      { src: imagePaths.lectureYouthSpace261002Second, alt: "해운대청년채움공간에서 청년 전·월세 계약 강의를 진행하는 현장" },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "강의 자료·현장 사진 확인",
    sourceNote: "윤정강의/261002_청년채움공간 발표자료·현장 사진",
  },
  {
    id: "self-support-housing-disputes-2026-09-30",
    slug: "busan-self-support-housing-disputes-2026-09-30",
    title: "부산광역시 자립지원전담기관 주거 분쟁 생존법 교육",
    shortTitle: "자립지원전담기관 주거 분쟁 생존법",
    institution: "부산광역시 자립지원전담기관",
    institutionType: "welfare",
    date: "2026-09-30",
    year: 2026,
    city: "부산",
    audience: "자립준비청년",
    audiences: ["자립준비청년", "청년"],
    topics: ["주거 분쟁", "임대차 계약", "보증금 보호", "가족·금전 분쟁"],
    lectureCategory: ["생활법률", "전세사기·주거", "청년", "기관 맞춤형"],
    format: "자립준비청년 대상 오프라인 교육",
    formatKind: "special-lecture",
    summary:
      "자립준비청년을 대상으로 주거 계약과 생활 속 분쟁을 사례로 설명한 교육입니다. 전세 계약 시 권리관계 확인, 가족 간 금전거래의 기록, 분쟁 예방에 필요한 증거 정리를 다뤘습니다.",
    curriculum: [
      "전세 계약 전 등기부등본과 선순위 권리 확인",
      "가족 간 지원금의 증여·대여 구분과 기록",
      "분쟁이 생겼을 때 계약서·송금 내역 등 자료 정리",
    ],
    imageSrc: imagePaths.lectureSelfSupport260930,
    images: [
      { src: imagePaths.lectureSelfSupport260930, alt: "부산광역시 자립지원전담기관 2026년 9월 30일 주거 분쟁 교육 현장" },
      { src: imagePaths.lectureSelfSupport260930Second, alt: "자립지원전담기관 주거 분쟁 교육에서 사례를 설명하는 강의실 전경" },
      { src: imagePaths.lectureSelfSupport260930Third, alt: "자립지원전담기관 주거 분쟁 교육을 듣는 참석자와 강사" },
    ],
    relatedLecturePages: ["/청년생활법률특강", "/전세사기예방교육", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "강의계획서·발표자료·현장 사진 확인",
    sourceNote: "윤정강의/260930_부산시자립지원전담기관_주거분쟁관련교육",
  },
  {
    id: "b-square-impact-scaleup-2026-09-29",
    slug: "b-square-impact-scaleup-2026-09-29",
    title: "비스퀘어 2026 임팩트 스케일업 마스터 클래스 법인설립·등기 실무",
    shortTitle: "임팩트 스케일업 법인설립·등기 실무",
    institution: "비스퀘어",
    institutionType: "startup-support",
    date: "2026-09-29",
    year: 2026,
    city: "부산",
    audience: "사회적기업·초기 창업팀",
    audiences: ["사회적기업", "초기 창업팀"],
    topics: ["법인설립", "법인등기", "정관", "주주·임원 구성", "창업 계약"],
    lectureCategory: ["창업·기업", "기관 맞춤형"],
    format: "2026 임팩트 스케일업 마스터 클래스",
    formatKind: "special-lecture",
    summary:
      "비스퀘어의 임팩트 스케일업 마스터 클래스에서 사회적기업과 초기 창업팀을 대상으로 법인설립·등기 실무를 설명했습니다. 창업 단계의 법인 형태 선택, 주주·임원 구조, 정관과 변경등기, 계약상 유의사항을 다뤘습니다.",
    curriculum: [
      "법인설립 전 상호·목적·자본금·주주·임원 구조 결정",
      "정관, 설립등기와 설립 후 변경등기 관리",
      "초기 창업팀의 계약·권한·기록 점검",
    ],
    imageSrc: imagePaths.lectureBSquare260929,
    images: [
      { src: imagePaths.lectureBSquare260929, alt: "비스퀘어 2026년 9월 29일 임팩트 스케일업 마스터 클래스 강의 현장" },
      { src: imagePaths.lectureBSquare260929Second, alt: "비스퀘어 법인설립·등기 실무 강의를 진행하는 소셜라운지 강의실" },
      { src: imagePaths.lectureBSquare260929Third, alt: "비스퀘어 마스터 클래스에서 법인설립 유의사항을 설명하는 강의 현장" },
    ],
    relatedLecturePages: ["/창업법률교육", "/기업법률교육", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "발표자료·현장 사진 확인",
    sourceNote: "윤정강의/260929_비스퀘어 발표자료·현장 사진",
  },
  {
    id: "self-support-housing-law-2026-09-16",
    slug: "busan-self-support-housing-law-2026-09-16",
    title: "부산광역시 자립지원전담기관 주거생활 법률 기초 교육",
    shortTitle: "자립지원전담기관 주거생활 법률 기초",
    institution: "부산광역시 자립지원전담기관",
    institutionType: "welfare",
    date: "2026-09-16",
    year: 2026,
    city: "부산",
    audience: "자립준비청년",
    audiences: ["자립준비청년", "청년"],
    topics: ["임대차 계약", "등기부등본", "전입신고·확정일자", "보증금 반환"],
    lectureCategory: ["전세사기·주거", "청년", "기관 맞춤형"],
    format: "주거생활 법률 기초 교육",
    formatKind: "special-lecture",
    summary:
      "부산광역시 자립지원전담기관에서 첫 집을 구하는 청년을 위해 주거생활 법률 기초를 안내했습니다. 집을 찾을 때의 위험 신호, 계약서와 등기부등본 확인, 전입신고·확정일자, 하자와 보증금 반환 문제를 다뤘습니다.",
    curriculum: [
      "집을 보기 전 소유자와 권리관계 확인",
      "계약서 핵심 항목과 특약 읽기",
      "전입신고·확정일자와 하자·보증금 반환 대응",
    ],
    imageSrc: imagePaths.lectureSelfSupport260916,
    images: [
      { src: imagePaths.lectureSelfSupport260916, alt: "부산광역시 자립지원전담기관 2026년 9월 16일 주거생활 법률 기초 교육 현장" },
      { src: imagePaths.lectureSelfSupport260916Second, alt: "자립지원전담기관 주거생활 법률 기초 교육에서 등기부등본 확인을 설명하는 현장" },
      { src: imagePaths.lectureSelfSupport260916Third, alt: "자립지원전담기관 주거생활 법률 기초 교육 강의실 전경" },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "강의계획서·발표자료·현장 사진 확인",
    sourceNote: "윤정강의/260916_부산시자립지원전담기관_임대차계약이해",
  },
  {
    id: "citizen-library-life-law",
    slug: "busan-citizen-library-life-law",
    title: "부산광역시립시민도서관 생활법률 특강",
    shortTitle: "시민도서관 생활법률 특강",
    institution: "부산광역시립시민도서관",
    institutionType: "library",
    date: "2025~2026",
    year: 2026,
    city: "부산",
    audience: "시민·성인 수강생",
    audiences: ["시민", "성인 수강생"],
    topics: [
      "전·월세계약",
      "전세사기 예방",
      "가족·금전·관계 분쟁",
      "생활 속 범죄 예방",
      "명예훼손·모욕",
      "개인정보보호",
      "온라인 범죄 예방",
    ],
    lectureCategory: ["생활법률", "전세사기·주거", "디지털 법률", "기관 맞춤형"],
    format: "성인 대상 야간 정기 특강(주차별 시리즈)",
    formatKind: "multi-session",
    summary:
      "부산광역시립시민도서관에서 진행한 성인 야간 생활법률 특강입니다. 전·월세계약, 생활 속 분쟁, 디지털·형사 예방 주제를 회차로 나누어 사례 중심으로 안내했습니다.",
    objectives: [
      "일상에서 마주치는 계약·분쟁 상황을 스스로 점검할 수 있게 돕습니다.",
      "전·월세·디지털·생활 범죄 예방의 확인 포인트를 정리합니다.",
    ],
    curriculum: [
      "전·월세계약의 기본 확인사항",
      "전세사기 예방과 서류 점검",
      "가족·금전·관계 문제의 예방과 대응 방향",
      "명예훼손·모욕·개인정보·온라인 범죄 예방",
    ],
    highlights: [
      "야간 성인 수강생 대상 연속 특강",
      "생활법률·주거·디지털 주제를 회차로 구성",
    ],
    imageSrc: imagePaths.lectureFourWeekComplete,
    images: [
      {
        src: imagePaths.lectureCitizenLibraryWeek1,
        alt: "부산광역시립시민도서관 생활법률 특강 1회차 현장",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek2,
        alt: "부산광역시립시민도서관 생활법률 특강 2회차 현장",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek3,
        alt: "부산광역시립시민도서관 야간 생활법률 특강에서 강의하는 안윤정 법무사",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek4,
        alt: "부산광역시립시민도서관 생활법률 특강 강의실 현장",
      },
    ],
    blogUrl: "https://blog.naver.com/law-yoon-91/224328590968",
    relatedLecturePages: [
      "/법률강의",
      "/전세사기예방교육",
      "/디지털법률교육",
      "/청년생활법률특강",
      "/부산법률전문가",
    ],
    featured: true,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력·블로그 원문 링크 확인",
    sourceNote:
      "lawyer-lectures 2026-06-07·2026-04-12; 시민도서관 1~4주차 이미지; RSS 224328590968",
  },
  {
    id: "self-support-jeonse-prevention",
    slug: "busan-self-support-jeonse-prevention",
    title: "부산광역시 자립지원전담기관 전세사기 예방 특강",
    shortTitle: "자립지원전담기관 전세사기 예방",
    institution: "부산광역시 자립지원전담기관",
    institutionType: "welfare",
    date: "2026-05-22",
    year: 2026,
    city: "부산",
    district: "연제구",
    audience: "청년·자립준비청년",
    audiences: ["자립준비청년", "청년"],
    topics: ["전세사기 예방", "전·월세 계약", "보증금 보호", "등기부등본 확인"],
    lectureCategory: ["전세사기·주거", "청년", "기관 맞춤형"],
    format: "청년·자립준비청년 대상 오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "부산광역시 자립지원전담기관에서 자립준비청년을 대상으로 전·월세 계약과 전세사기 예방을 안내한 특강입니다. 첫 보금자리를 마련할 때 확인해야 할 계약·등기부 포인트를 중심으로 구성했습니다.",
    objectives: [
      "주거 계약 전 확인 순서를 정리합니다.",
      "등기부등본·확정일자 등 기본 점검을 안내합니다.",
    ],
    imageSrc: imagePaths.lectureBusanSelfSupportJeonse,
    images: [
      {
        src: imagePaths.lectureBusanSelfSupportJeonse,
        alt: "부산광역시 자립지원전담기관 전세사기 예방교육 강의 현장",
      },
    ],
    relatedLecturePages: [
      "/전세사기예방교육",
      "/청년생활법률특강",
      "/법률강의",
    ],
    featured: true,
    verified: true,
    verificationNote: "현장 사진·공식 프로필(2026.05.22) 확인",
    sourceNote: "프로필 PDF 2026.05.22; lawyer-track-record",
  },
  {
    id: "self-support-daily-dispute-survival",
    slug: "busan-self-support-daily-dispute-survival",
    title: "부산광역시 자립지원전담기관 일상분쟁 생존법 특강",
    shortTitle: "자립지원전담기관 일상분쟁 생존법",
    institution: "부산광역시 자립지원전담기관",
    institutionType: "welfare",
    date: "2026-07-24",
    year: 2026,
    city: "부산",
    audience: "청년·자립준비청년",
    audiences: ["자립준비청년", "청년"],
    topics: ["일상분쟁", "생활법률", "계약", "분쟁 예방"],
    lectureCategory: ["생활법률", "청년", "기관 맞춤형"],
    format: "청년·자립준비청년 대상 오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "자립준비청년을 대상으로 가족 간 금전 지원, 전세 계약, 일상 속 관계와 금전 문제를 사례로 살펴본 특강입니다. 증여와 대여의 구분, 계약서와 송금 기록을 남기는 방법을 안내했습니다.",
    curriculum: [
      "가족 간 지원금의 증여·대여 구분",
      "전세 계약 전 권리관계와 계약서 확인",
      "분쟁 예방을 위한 문자·확인서·송금 기록 정리",
    ],
    imageSrc: imagePaths.lectureSelfSupport260724,
    images: [
      { src: imagePaths.lectureSelfSupport260724, alt: "부산광역시 자립지원전담기관 2026년 7월 24일 일상분쟁 생존법 특강 현장" },
      { src: imagePaths.lectureSelfSupport260724Second, alt: "자립지원전담기관 일상분쟁 생존법 특강에서 사례 문제를 설명하는 현장" },
      { src: imagePaths.lectureSelfSupport260724Third, alt: "자립지원전담기관 일상분쟁 생존법 특강 도입 화면과 참석자" },
    ],
    relatedLecturePages: ["/청년생활법률특강", "/전세사기예방교육", "/법률강의"],
    featured: true,
    verified: true,
    verificationNote: "공식 프로필·발표자료·현장 사진 확인",
    sourceNote: "프로필 PDF 2026.07.24; 윤정강의/260724_부산시자립지원전담기관_일상분쟁 생존법 특강",
  },
  {
    id: "haeundae-startup-law-2026-07",
    slug: "haeundae-youth-space-startup-law-2026-07",
    title: "해운대청년채움공간 창업법률 특강",
    shortTitle: "해운대청년채움공간 창업법률",
    institution: "해운대청년채움공간",
    institutionType: "youth-center",
    date: "2026-07-16",
    year: 2026,
    city: "부산",
    district: "해운대구",
    audience: "청년·예비창업자",
    audiences: ["청년", "예비창업자"],
    topics: ["창업법률", "계약", "법인", "분쟁 예방"],
    lectureCategory: ["창업·기업", "청년", "기관 맞춤형"],
    format: "청년·예비창업자 대상 오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "해운대청년채움공간에서 창업 과정에서 확인해야 할 계약·법인·분쟁 예방 포인트를 안내한 특강입니다.",
    imageSrc: imagePaths.activityYouthSpace,
    images: [
      { src: imagePaths.activityYouthSpace, alt: "해운대청년채움공간 강의 현장" },
      { src: imagePaths.lectureStartupLaw260716Room, alt: "2026년 7월 16일 창업 경영관리 법률 강의를 듣는 참석자와 강의실" },
      { src: imagePaths.lectureStartupLaw260716Lecturer, alt: "2026년 7월 16일 자금계획·자금조달 내용을 설명하는 강의 현장" },
      { src: imagePaths.lectureStartupLaw260716Side, alt: "2026년 7월 16일 창업법률 특강에서 사례를 설명하는 강사와 참석자" },
    ],
    relatedLecturePages: ["/창업법률교육", "/청년생활법률특강", "/법률강의"],
    featured: true,
    verified: true,
    verificationNote: "공식 프로필(2026.07.16)·현장 사진 확인",
    sourceNote: "프로필 PDF 2026.07.16; lawyer-track-record; 윤정강의/260716_경영관리법률프로그램 현장 사진",
  },
  {
    id: "changwon-youth-vision-center",
    slug: "changwon-youth-vision-center",
    title: "창원청년비전센터 청년 생활법률 특강",
    shortTitle: "창원청년비전센터 생활법률",
    institution: "창원청년비전센터",
    institutionType: "youth-center",
    date: "2026-07-02",
    year: 2026,
    city: "창원",
    audience: "청년",
    audiences: ["청년"],
    topics: [
      "청년 생활법률",
      "전월세 계약",
      "금전분쟁",
      "계약",
      "온라인 법률문제",
      "일상 분쟁 예방",
    ],
    lectureCategory: ["청년", "생활법률", "디지털 법률"],
    format: "청년 대상 생활법률 특강",
    formatKind: "special-lecture",
    summary:
      "창원청년비전센터에서 청년을 대상으로 진행한 생활법률 특강입니다. 주거·계약·금전·온라인 상황에서 자주 마주치는 확인 포인트를 사례 중심으로 안내했습니다.",
    imageSrc: imagePaths.lectureChangwonYouthVision,
    images: [
      {
        src: imagePaths.lectureChangwonYouthVision,
        alt: "창원청년비전센터 청년 생활법률 교육 현장",
      },
      {
        src: imagePaths.lectureChangwonYouthVisionSecond,
        alt: "창원청년비전센터에서 생활법률 사례를 설명하는 강의 현장",
      },
      {
        src: imagePaths.lectureChangwonYouthVisionThird,
        alt: "창원청년비전센터 청년 생활법률 특강 강의실 전경",
      },
    ],
    relatedLecturePages: [
      "/청년생활법률특강",
      "/법률강의",
      "/디지털법률교육",
    ],
    featured: true,
    verified: true,
    verificationNote: "현장 사진·공식 프로필(2026.07.02) 확인",
    sourceNote: "프로필 PDF 2026.07.02; public/image/강의-창원청년비전센터.jpg",
  },
  {
    id: "yangsan-high-school-career-talk",
    slug: "yangsan-jeil-high-career-talk",
    title: "양산제일고 법무사 진로특강",
    shortTitle: "양산제일고 진로특강",
    institution: "양산제일고",
    institutionType: "school",
    date: "2026-05-21",
    year: 2026,
    city: "양산",
    audience: "고등학생",
    audiences: ["고등학생"],
    topics: ["법무사 업무", "법률전문직 진로", "법무사 시험", "직업 소개"],
    lectureCategory: ["학교·진로"],
    format: "고등학교 진로특강",
    formatKind: "career-talk",
    summary:
      "양산제일고 학생들을 대상으로 법무사 업무와 자격 준비 과정, 실제 업무 경험을 나눈 진로특강입니다.",
    objectives: [
      "법률전문직으로서 법무사 업무를 소개합니다.",
      "진로 탐색에 도움이 되는 현실적인 준비 과정을 안내합니다.",
    ],
    imageSrc: imagePaths.lectureYangsanHighSchool,
    images: [
      {
        src: imagePaths.lectureYangsanHighSchool,
        alt: "양산제일고등학교 법무사 진로특강 현장",
      },
    ],
    relatedLecturePages: [
      "/법무사진로특강",
      "/학교법률교육",
      "/법률강의",
    ],
    featured: true,
    verified: true,
    verificationNote: "현장 사진·공식 프로필(2026.05.21) 확인",
    sourceNote: "프로필 PDF 2026.05.21",
  },
  {
    id: "haeundae-youth-job-growth-cafe",
    slug: "haeundae-youth-job-growth-cafe",
    title: "해운대 청년 JOB성장카페 청년 맞춤 법률 강의",
    shortTitle: "해운대 청년 JOB성장카페 강의",
    institution: "해운대 청년 JOB성장카페",
    institutionType: "youth-center",
    date: "2025~2026",
    year: 2026,
    city: "부산",
    district: "해운대구",
    venue: "해운대 청년채움공간 연계",
    audience: "청년·사회초년생",
    audiences: ["청년", "사회초년생"],
    topics: [
      "전세사기 예방",
      "전월세 계약",
      "등기부 확인",
      "돈·부동산·관계 분쟁",
      "취업 관련 생활법률",
    ],
    lectureCategory: ["청년", "전세사기·주거", "생활법률", "기관 맞춤형"],
    format: "해운대 청년채움공간 연계 강의",
    formatKind: "special-lecture",
    summary:
      "해운대 청년채움공간(청년 JOB성장카페)과 연계해 청년의 취업·주거 상황에 맞춘 생활법률을 안내한 강의입니다. 해운대·수영·동래 청년을 대상으로 전세계약·등기부 확인과 분쟁 예방을 다루었습니다.",
    imageSrc: imagePaths.lectureHaeundaeSuyeongDongnae,
    images: [
      {
        src: imagePaths.lectureHaeundaeSuyeongDongnae,
        alt: "해운대 청년 대상 전세사기 예방·등기부 확인 강의 현장",
      },
      {
        src: imagePaths.activityYouthSpace,
        alt: "해운대 청년채움공간 연계 법률 강의 현장",
      },
      {
        src: imagePaths.lectureMoneyPropertyDispute,
        alt: "청년 대상 돈·부동산·관계 분쟁 예방 강의 현장",
      },
    ],
    relatedLecturePages: [
      "/전세사기예방교육",
      "/청년생활법률특강",
      "/법률강의",
    ],
    featured: true,
    verified: true,
    verificationNote: "현장 사진·프로젝트 활동 기록 확인",
    sourceNote:
      "lawyer-lectures 2026-01-25·2026-01-30; lawyer-activities 해운대 청년채움공간",
  },
  {
    id: "lh-busan-changjo-collab",
    slug: "lh-busan-ccei-life-law",
    title: "LH·부산창조경제혁신센터 청년·시민 생활법률 프로그램",
    shortTitle: "LH·창경 생활법률 프로그램",
    institution: "LH · 부산창조경제혁신센터",
    institutionType: "startup-support",
    date: "2025",
    year: 2025,
    city: "부산",
    audience: "청년·시민",
    audiences: ["청년", "시민"],
    topics: ["생활법률 상담", "청년 정책 연계 교육"],
    lectureCategory: ["청년", "기관 맞춤형", "창업·기업"],
    format: "공공기관 협업 프로그램 내 강의·상담",
    formatKind: "seminar",
    summary:
      "LH(한국토지주택공사)·부산창조경제혁신센터와 협업한 프로그램에서 청년·시민을 대상으로 생활법률 강의·상담을 진행했습니다.",
    relatedLecturePages: [
      "/법률강의",
      "/청년생활법률특강",
      "/창업법률교육",
      "/공공기관법률교육",
      "/부산법률전문가",
    ],
    featured: false,
    verified: true,
    verificationNote: "프로젝트 활동·프로필 기록으로 확인",
    sourceNote: "lawyer-profile lawyerLectures[3]; lawyer-activities lh",
  },
  {
    id: "youth-jeonse-prevention-series",
    slug: "youth-jeonse-prevention-series",
    title: "청년 전세사기 예방 오프라인 강의 시리즈",
    shortTitle: "청년 전세사기 예방 시리즈",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025~2026",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["전세사기 예방", "등기부등본 확인", "확정일자"],
    lectureCategory: ["전세사기·주거", "청년"],
    format: "오프라인 강의(복수 회차)",
    formatKind: "multi-session",
    summary:
      "청년을 대상으로 전세사기 예방 주제의 오프라인 강의를 여러 회차로 진행했습니다. 등기부등본 확인·확정일자 등 실전 체크포인트를 중심으로 구성했습니다.",
    imageSrc: imagePaths.lectureJeonseVaccination,
    images: [
      {
        src: imagePaths.lectureJeonseVaccination,
        alt: "청년 전세사기 예방 오프라인 강의 현장",
      },
      {
        src: imagePaths.lectureJeonseLegalEducation,
        alt: "전세사기 예방 법률 교육 특강 현장",
      },
      {
        src: imagePaths.lectureYouthMostSoughtJeonse,
        alt: "청년 전세사기 예방 강의 현장",
      },
      {
        src: imagePaths.lectureYouthJeonsePrevention,
        alt: "부산 청년 전세사기 예방특강 현장",
      },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강", "/법률강의"],
    featured: true,
    verified: true,
    verificationNote: "회차별 현장 사진·프로젝트 이력 확인",
    sourceNote:
      "lawyer-lectures 2025-08-20·2025-09-01·2025-09-26·2026-01-15",
  },
  {
    id: "youth-digital-law-guide",
    slug: "youth-digital-law-guide",
    title: "청년 디지털 법률 가이드 강의",
    shortTitle: "디지털 법률 가이드",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025-08-31",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["온라인 사기", "명예훼손", "모욕", "개인정보", "디지털 법률 리스크"],
    lectureCategory: ["디지털 법률", "청년"],
    format: "오프라인 강의",
    formatKind: "lecture",
    summary:
      "온라인에서 마주치는 법적 위험을 다룬 청년 대상 디지털 법률 가이드 강의입니다. 명예훼손·모욕·개인정보·온라인 사기 예방을 사례로 안내했습니다.",
    imageSrc: imagePaths.lectureOnlineSurvival,
    images: [
      {
        src: imagePaths.lectureOnlineSurvival,
        alt: "청년 대상 디지털·온라인 법률 가이드 강의 현장",
      },
      {
        src: imagePaths.lectureOnlineSurvivalSecond,
        alt: "청년 디지털 법률 가이드 강의에서 사이버 명예훼손을 설명하는 현장",
      },
      {
        src: imagePaths.lectureOnlineSurvivalThird,
        alt: "청년 디지털 법률 가이드 강의를 진행하는 강사와 강의 화면",
      },
    ],
    sourceNote: "lawyer-lectures 2025-08-31; 윤정강의/250826_해운대청년채움공간_디지털법률가이드",
    relatedLecturePages: [
      "/디지털법률교육",
      "/청년생활법률특강",
      "/법률강의",
    ],
    featured: false,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
  },
  {
    id: "youth-mistake-crime-lecture",
    slug: "youth-mistake-crime-lecture",
    title: "청년 대상 생활 속 형사 리스크 예방 강의",
    shortTitle: "실수로 범죄가 되는 순간들",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025-08-01",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: [
      "생활 속 범죄",
      "온라인 행동과 법적 책임",
      "명예훼손",
      "모욕",
      "개인정보",
      "형사 리스크 예방",
    ],
    lectureCategory: ["디지털 법률", "청년", "생활법률"],
    format: "오프라인 강의",
    formatKind: "special-lecture",
    summary:
      "청년들이 일상에서 모르고 저지를 수 있는 형사 리스크를 사례로 짚어본 강의입니다. 온라인·일상 행동과 법적 책임의 경계를 예방 관점에서 안내했습니다.",
    imageSrc: imagePaths.lectureMistakeCrime,
    images: [
      {
        src: imagePaths.lectureMistakeCrime,
        alt: "청년 대상 생활 속 형사 리스크 예방 강의 현장",
      },
      {
        src: imagePaths.lectureMistakeCrimeSecond,
        alt: "실수로 범죄가 되는 순간들 강의에서 실수 방지 3원칙을 설명하는 현장",
      },
    ],
    relatedLecturePages: [
      "/디지털법률교육",
      "/청년생활법률특강",
      "/법률강의",
    ],
    featured: false,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2025-08-01",
  },
  {
    id: "youth-law-essential-lecture",
    slug: "youth-life-law-basics",
    title: "청년 대상 생활법률 기초 강의",
    shortTitle: "생활법률 기초",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025-07-26",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["생활법률 기초", "일상 속 법", "계약", "분쟁 예방"],
    lectureCategory: ["생활법률", "청년"],
    format: "오프라인 강의",
    formatKind: "lecture",
    summary:
      "일상 곳곳에 스며 있는 법률 문제를 기초부터 짚어본 청년 대상 강의입니다.",
    imageSrc: imagePaths.lectureLawEssential,
    images: [
      {
        src: imagePaths.lectureLawEssential,
        alt: "청년 대상 생활법률 기초 강의 현장",
      },
      {
        src: imagePaths.lectureLawEssentialSecond,
        alt: "법 없이도 살 수 없어요 강의에서 생활법률 사례를 설명하는 현장",
      },
      {
        src: imagePaths.lectureLawEssentialThird,
        alt: "법 없이도 살 수 없어요 강의 제목 화면 앞에서 진행하는 강의 현장",
      },
    ],
    relatedLecturePages: ["/청년생활법률특강", "/전세사기예방교육", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2025-07-26",
  },
  {
    id: "housing-contract-practical-guide",
    slug: "youth-housing-contract-guide",
    title: "청년 주거계약 실전 가이드 강의",
    shortTitle: "주거계약 실전 가이드",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025-07-02",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["주거계약 실무", "전·월세 계약 체크리스트"],
    lectureCategory: ["전세사기·주거", "청년"],
    format: "오프라인 강의",
    formatKind: "lecture",
    summary:
      "청년을 위한 주거계약 실전 가이드 강의로, 계약 전후 확인해야 할 실무 체크포인트를 안내했습니다.",
    imageSrc: imagePaths.lectureHousingContractGuide,
    images: [
      {
        src: imagePaths.lectureHousingContractGuide,
        alt: "청년 주거계약 실전 가이드 강의 현장",
      },
      {
        src: imagePaths.lectureHousingContractGuideSecond,
        alt: "주거계약 실전 가이드 강의를 듣는 참석자와 강의실 전경",
      },
      {
        src: imagePaths.lectureHousingContractGuideThird,
        alt: "주거계약 실전 가이드 강의에서 참석자에게 설명하는 강사",
      },
      {
        src: imagePaths.lectureHousingContractGuideFourth,
        alt: "주거계약 실전 가이드 강의 제목 화면과 함께 진행하는 강의 현장",
      },
    ],
    relatedLecturePages: [
      "/전세사기예방교육",
      "/청년생활법률특강",
      "/법률강의",
    ],
    featured: false,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2025-07-02",
  },
  {
    id: "citizen-library-week-1",
    slug: "busan-citizen-library-week-1",
    title: "시민도서관 생활법률 1회차 · 전·월세계약",
    shortTitle: "시민도서관 1회차 · 전·월세계약",
    institution: "부산광역시립시민도서관",
    institutionType: "library",
    date: "2026-06",
    year: 2026,
    city: "부산",
    audience: "시민·성인 수강생",
    audiences: ["시민", "성인 수강생"],
    topics: ["전·월세계약", "계약 체크리스트"],
    lectureCategory: ["생활법률", "전세사기·주거"],
    format: "성인 야간 특강 1회차",
    formatKind: "lecture",
    summary:
      "부산광역시립시민도서관 생활법률 시리즈 1회차로, 전·월세계약에서 꼭 확인할 서류를 사례로 안내했습니다.",
    imageSrc: imagePaths.lectureCitizenLibraryWeek1,
    images: [
      {
        src: imagePaths.lectureCitizenLibraryWeek1,
        alt: "부산광역시립시민도서관 생활법률 특강 1회차 현장",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek1Second,
        alt: "시민도서관 1회차에서 등기부등본 보는 법을 설명하는 강의 현장",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek1Third,
        alt: "시민도서관 1회차 전·월세계약 특강을 듣는 참석자와 강사",
      },
    ],
    relatedLecturePages: ["/부산도서관법률특강", "/법률강의", "/전세사기예방교육"],
    featured: false,
    verified: true,
    verificationNote: "시민도서관 1주차 현장 사진 확인",
    sourceNote: "lectureCitizenLibraryWeek1; lawyer-lectures 2026-06-07",
  },
  {
    id: "citizen-library-week-2",
    slug: "busan-citizen-library-week-2",
    title: "시민도서관 생활법률 2회차 · 생활 분쟁 예방",
    shortTitle: "시민도서관 2회차 · 분쟁 예방",
    institution: "부산광역시립시민도서관",
    institutionType: "library",
    date: "2026-06",
    year: 2026,
    city: "부산",
    audience: "시민·성인 수강생",
    audiences: ["시민", "성인 수강생"],
    topics: ["가족·금전·관계 분쟁", "생활 분쟁 예방"],
    lectureCategory: ["생활법률"],
    format: "성인 야간 특강 2회차",
    formatKind: "lecture",
    summary:
      "일상에서 자주 생기는 금전·관계 분쟁을 예방 관점에서 정리한 시민도서관 2회차 특강입니다.",
    imageSrc: imagePaths.lectureCitizenLibraryWeek2,
    images: [
      {
        src: imagePaths.lectureCitizenLibraryWeek2,
        alt: "부산광역시립시민도서관 생활법률 특강 2회차 현장",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek2Second,
        alt: "시민도서관 2회차에서 가족끼리 금전 문제를 설명하는 강의 현장",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek2Third,
        alt: "시민도서관 2회차 생활 분쟁 예방 특강 강의실 전경",
      },
    ],
    relatedLecturePages: ["/부산도서관법률특강", "/법률강의", "/청년생활법률특강"],
    featured: false,
    verified: true,
    verificationNote: "시민도서관 2주차 현장 사진 확인",
    sourceNote: "lectureCitizenLibraryWeek2",
  },
  {
    id: "citizen-library-week-3",
    slug: "busan-citizen-library-week-3",
    title: "시민도서관 생활법률 3회차 · 디지털·형사 예방",
    shortTitle: "시민도서관 3회차 · 디지털 예방",
    institution: "부산광역시립시민도서관",
    institutionType: "library",
    date: "2026-06",
    year: 2026,
    city: "부산",
    audience: "시민·성인 수강생",
    audiences: ["시민", "성인 수강생"],
    topics: ["명예훼손·모욕", "개인정보보호", "온라인 범죄 예방"],
    lectureCategory: ["생활법률", "디지털 법률"],
    format: "성인 야간 특강 3회차",
    formatKind: "lecture",
    summary:
      "온라인·일상에서 쉽게 놓치는 명예훼손·개인정보·형사 리스크를 예방 중심으로 안내한 3회차입니다.",
    imageSrc: imagePaths.lectureCitizenLibraryWeek3,
    images: [
      {
        src: imagePaths.lectureCitizenLibraryWeek3,
        alt: "부산광역시립시민도서관 생활법률 특강이 열린 강의실과 수강 시민들, 1회차 수업 모습",
      },
    ],
    relatedLecturePages: ["/부산도서관법률특강", "/디지털법률교육", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "시민도서관 안내문·3회차 발표자료 확인. 현장 사진은 같은 과정의 1회차에서 촬영",
    sourceNote: "lectureCitizenLibraryWeek3",
  },
  {
    id: "citizen-library-week-4",
    slug: "busan-citizen-library-week-4",
    title: "시민도서관 생활법률 4회차 · 종합 정리",
    shortTitle: "시민도서관 4회차 · 종합 정리",
    institution: "부산광역시립시민도서관",
    institutionType: "library",
    date: "2026-06",
    year: 2026,
    city: "부산",
    audience: "시민·성인 수강생",
    audiences: ["시민", "성인 수강생"],
    topics: ["전세사기 예방", "생활법률 종합", "체크리스트"],
    lectureCategory: ["생활법률", "전세사기·주거", "기관 맞춤형"],
    format: "성인 야간 특강 4회차",
    formatKind: "lecture",
    summary:
      "4주 과정의 핵심 체크리스트를 다시 정리하며, 현장에서 바로 적용할 순서를 복습한 마무리 회차입니다.",
    imageSrc: imagePaths.lectureCitizenLibraryWeek4,
    images: [
      {
        src: imagePaths.lectureCitizenLibraryWeek4,
        alt: "부산광역시립시민도서관 야간 생활법률 특강에서 시민들에게 강의하는 안윤정 법무사, 2회차 수업 모습",
      },
      {
        src: imagePaths.lectureCitizenLibraryWeek4Second,
        alt: "같은 과정이 열린 시민도서관 강의실 (2회차 수업 사진)",
      },
    ],
    relatedLecturePages: ["/부산도서관법률특강", "/법률강의", "/전세사기예방교육"],
    featured: false,
    verified: true,
    verificationNote: "시민도서관 안내문·4회차 발표자료 확인. 현장 사진은 같은 과정의 다른 회차에서 촬영",
    sourceNote: "lectureCitizenLibraryWeek4; lectureFourWeekComplete",
  },
  {
    id: "youth-money-property-dispute",
    slug: "youth-money-property-dispute",
    title: "청년 돈·부동산·관계 분쟁 예방 특강",
    shortTitle: "돈·부동산·관계 분쟁 예방",
    institution: "해운대·수영·동래 청년 대상 출강",
    institutionType: "youth-center",
    date: "2026-01-30",
    year: 2026,
    city: "부산",
    district: "해운대구",
    audience: "청년·사회초년생",
    audiences: ["청년", "사회초년생"],
    topics: ["금전분쟁", "부동산 분쟁", "관계 분쟁 예방"],
    lectureCategory: ["청년", "생활법률"],
    format: "청년 대상 오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "청년의 일상에서 자주 생기는 금전·부동산·관계 분쟁을 예방 관점으로 정리한 특강입니다.",
    imageSrc: imagePaths.lectureMoneyPropertyDispute,
    images: [
      {
        src: imagePaths.lectureMoneyPropertyDispute,
        alt: "청년 대상 돈·부동산·관계 분쟁 예방 강의 현장",
      },
      {
        src: imagePaths.lectureMoneyPropertyDisputeSecond,
        alt: "돈·부동산·관계 분쟁 예방 특강에서 사례 문제를 함께 푸는 현장",
      },
      {
        src: imagePaths.lectureMoneyPropertyDisputeThird,
        alt: "청년 분쟁 예방 특강 자료를 작성하는 참석자 현장",
      },
    ],
    relatedLecturePages: ["/청년생활법률특강", "/전세사기예방교육", "/법률강의"],
    featured: true,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2026-01-30",
  },
  {
    id: "youth-jeonse-legal-education",
    slug: "youth-jeonse-legal-education",
    title: "청년 전세사기 예방 법률교육 · 등기부·확정일자",
    shortTitle: "전세사기 예방 · 등기부·확정일자",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2026-01-15",
    year: 2026,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["전세사기 예방", "등기부등본", "확정일자"],
    lectureCategory: ["전세사기·주거", "청년"],
    format: "오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "등기부등본·확정일자 등 전세 계약 전 확인 순서를 중심으로 구성한 청년 전세사기 예방 법률교육입니다.",
    imageSrc: imagePaths.lectureJeonseLegalEducation,
    images: [
      {
        src: imagePaths.lectureJeonseLegalEducation,
        alt: "전세사기 예방 법률 교육 특강 현장",
      },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강"],
    featured: true,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2026-01-15",
  },
  {
    id: "youth-jeonse-most-sought",
    slug: "youth-jeonse-most-sought",
    title: "청년 전세사기 예방 강의 · 자주 묻는 질문 중심",
    shortTitle: "청년 전세사기 예방 · FAQ 중심",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025-09-26",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["전세사기 예방", "보증금 보호", "계약 점검"],
    lectureCategory: ["전세사기·주거", "청년"],
    format: "오프라인 강의",
    formatKind: "lecture",
    summary:
      "청년들이 가장 많이 묻는 전세 계약·보증금 보호 질문을 모아 예방 체크리스트로 안내한 강의입니다.",
    imageSrc: imagePaths.lectureYouthMostSoughtJeonse,
    images: [
      {
        src: imagePaths.lectureYouthMostSoughtJeonse,
        alt: "청년 전세사기 예방 강의 현장",
      },
      {
        src: imagePaths.lectureYouthMostSoughtJeonseSecond,
        alt: "청년 전세사기 예방 강의를 듣는 참석자와 강의실 전경",
      },
      {
        src: imagePaths.lectureYouthMostSoughtJeonseThird,
        alt: "청년 전세사기 예방 강의에서 보증금 확인 순서를 설명하는 현장",
      },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강"],
    featured: false,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2025-09-26",
  },
  {
    id: "youth-jeonse-offline-session",
    slug: "youth-jeonse-offline-session",
    title: "청년 전세사기 예방특강 오프라인 성료",
    shortTitle: "청년 전세사기 예방특강",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025-09-01",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["전세사기 예방", "계약 실무"],
    lectureCategory: ["전세사기·주거", "청년"],
    format: "오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "부산 청년 대상 전세사기 예방특강을 오프라인으로 진행하며, 계약 전후 확인 순서를 실전적으로 안내했습니다.",
    imageSrc: imagePaths.lectureYouthJeonsePrevention,
    images: [
      {
        src: imagePaths.lectureYouthJeonsePrevention,
        alt: "부산 청년 전세사기 예방특강 현장",
      },
      {
        src: imagePaths.lectureYouthJeonsePreventionSecond,
        alt: "청년 전세사기 예방특강에서 계약 시 자주 발생하는 실수를 설명하는 현장",
      },
      {
        src: imagePaths.lectureYouthJeonsePreventionThird,
        alt: "청년 전세사기 예방특강 제목 화면 앞에서 진행하는 강의 현장",
      },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강", "/법률강의"],
    featured: false,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2025-09-01",
  },
  {
    id: "youth-jeonse-vaccination",
    slug: "youth-jeonse-vaccination",
    title: "청년 전세사기 예방접종 특강",
    shortTitle: "전세사기 예방접종 특강",
    institution: "부산 지역 청년·기관 대상 출강",
    institutionType: "other",
    date: "2025-08-20",
    year: 2025,
    city: "부산",
    audience: "청년",
    audiences: ["청년"],
    topics: ["전세사기 예방", "사전 점검"],
    lectureCategory: ["전세사기·주거", "청년"],
    format: "오프라인 특강",
    formatKind: "special-lecture",
    summary:
      "계약 전 ‘예방접종’처럼 확인해야 할 항목을 짧게 정리한 청년 전세사기 예방 특강입니다.",
    imageSrc: imagePaths.lectureJeonseVaccination,
    images: [
      {
        src: imagePaths.lectureJeonseVaccination,
        alt: "청년 전세사기 예방 오프라인 강의 현장",
      },
    ],
    relatedLecturePages: ["/전세사기예방교육", "/청년생활법률특강"],
    featured: false,
    verified: true,
    verificationNote: "현장 사진·프로젝트 이력 확인",
    sourceNote: "lawyer-lectures 2025-08-20",
  },
];

export function getVerifiedLectureHistory(): LectureHistoryEntry[] {
  return lectureHistory.filter((entry) => entry.verified);
}

export function getLectureHistoryById(
  id: string,
): LectureHistoryEntry | undefined {
  return lectureHistory.find((entry) => entry.id === id);
}

export function getLectureHistoryBySlug(
  slug: string,
): LectureHistoryEntry | undefined {
  return getVerifiedLectureHistory().find((entry) => entry.slug === slug);
}

export function getAllLectureHistorySlugs(): string[] {
  return getVerifiedLectureHistory().map((entry) => entry.slug);
}

export function getFeaturedLectureHistory(): LectureHistoryEntry[] {
  return getVerifiedLectureHistory().filter((entry) => entry.featured);
}

export function getLectureHistoryByIds(ids: string[]): LectureHistoryEntry[] {
  return ids
    .map((id) => getLectureHistoryById(id))
    .filter((entry): entry is LectureHistoryEntry => Boolean(entry))
    .filter((entry) => entry.verified);
}

export function getRecentLectureHistory(limit = 3): LectureHistoryEntry[] {
  return [...getVerifiedLectureHistory()]
    .sort((a, b) => compareLectureHistoryDate(b, a))
    .slice(0, limit);
}

/**
 * 개별 회차가 따로 등록된 묶음 항목(예: 시민도서관 4회차 묶음, 청년 전세사기 예방 시리즈)인지.
 * 기간(YYYY~YYYY)으로 적혀 있고 같은 기관의 다른 항목이 있으면 묶음으로 본다 — 실적을 두 번 세지 않기 위함.
 */
export function isUmbrellaLectureEntry(
  entry: LectureHistoryEntry,
  all: LectureHistoryEntry[] = getVerifiedLectureHistory(),
): boolean {
  if (!entry.date?.includes("~")) return false;
  return all.some((other) => other.id !== entry.id && other.institution === entry.institution);
}

/** 주제 페이지에 보여 줄 실제 강의 — 최근 강의가 먼저 보이도록 날짜순(같으면 대표 강의 우선), 묶음 항목 제외 */
export function getRelatedLectureHistoryForPage(
  pagePath: string,
  limit = 3,
): LectureHistoryEntry[] {
  const normalized = pagePath.startsWith("/") ? pagePath : `/${pagePath}`;
  const all = getVerifiedLectureHistory();
  return all
    .filter((entry) =>
      (entry.relatedLecturePages ?? []).some(
        (href) => href === normalized || href.startsWith(`${normalized}#`),
      ),
    )
    .filter((entry) => !isUmbrellaLectureEntry(entry, all))
    .sort((a, b) => compareLectureHistoryDate(b, a) || Number(b.featured) - Number(a.featured))
    .slice(0, limit);
}

function compareLectureHistoryDate(
  a: LectureHistoryEntry,
  b: LectureHistoryEntry,
): number {
  const aKey = a.date?.replace(/~/g, "-") ?? String(a.year ?? 0);
  const bKey = b.date?.replace(/~/g, "-") ?? String(b.year ?? 0);
  return aKey.localeCompare(bKey);
}
