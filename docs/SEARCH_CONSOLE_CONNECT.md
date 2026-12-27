# Google Search Console 연결 방법

관리자 화면 `/admin/seo`의 **Google 검색 실적** 칸에 클릭·노출·순위와 AI 답변 노출을 보여 주기 위한 설정이다. 한 번만 하면 된다.

읽기 권한만 쓴다. 이 연결로 색인이나 사이트 설정이 바뀌는 일은 없다.

## 1. 서비스 계정 만들기 (Google Cloud)

1. [Google Cloud 콘솔](https://console.cloud.google.com/)에서 프로젝트를 하나 만든다.
2. **API 및 서비스 → 라이브러리**에서 `Google Search Console API`를 찾아 **사용**을 누른다.
3. **IAM 및 관리자 → 서비스 계정 → 서비스 계정 만들기**. 이름만 정하고 역할은 주지 않는다.
4. 만든 계정의 **키 → 키 추가 → 새 키 → JSON**을 눌러 파일을 내려받는다.

## 2. Search Console에 읽기 권한 주기

1. [Search Console](https://search.google.com/search-console)에서 다옴 속성을 연다.
2. **설정 → 사용자 및 권한 → 사용자 추가**.
3. 서비스 계정 이메일(`...iam.gserviceaccount.com`)을 넣고 권한은 **제한됨**으로 둔다.

같은 화면의 **설정 → Search generative AI**가 '포함'인지도 확인한다. 제외돼 있으면 Google AI 답변에 나오지 않는다.

## 3. Cloudflare에 키 넣기

1. **Workers & Pages → daom → 설정 → 변수 및 비밀**.
2. 이름 `GSC_SERVICE_ACCOUNT_JSON`, 유형 **비밀(Secret)**, 값은 내려받은 JSON 파일 내용 전체.
3. 다시 배포한다.

속성이 여러 개면 도메인 속성을 먼저 쓴다. 다른 속성을 쓰려면 `GSC_SITE_URL`에 Search Console에 보이는 주소를 그대로 넣는다.

## 주의

- **키 파일을 저장소에 올리지 않는다.** 이 저장소는 공개다. 채팅이나 메일로도 보내지 않는다.
- 키가 새었다면 Google Cloud에서 그 키를 삭제하고 새로 만든다.
- 최근 3일은 Google 집계가 끝나지 않아 표에서 뺀다. AI 답변 실적은 2026-05-18부터 있고, 검색어와 순위는 Google이 주지 않는다.
- 네이버 실적은 들어 있지 않다. 이 표만 보고 페이지를 지우거나 합치지 않는다.

## 문제가 생기면

| 화면 문구 | 확인할 것 |
| --- | --- |
| 권한이 없습니다 | API를 켰는지, 2번에서 이메일을 추가했는지 |
| 이 사이트가 없습니다 | 2번에서 다른 속성에 추가하지 않았는지 |
| 서비스 계정을 확인하지 못했습니다 | Google Cloud에서 키가 삭제됐는지 |
| JSON 형식이 아닙니다 | 파일 내용을 처음 `{`부터 끝 `}`까지 넣었는지 |

코드: `functions/_lib/admin-ops/search-console.ts`, `src/components/admin/SearchPerformancePanel.tsx`
