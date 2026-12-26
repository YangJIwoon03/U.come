# English Pattern Lab — News Reader v1.7 (2026-12-26)

## 확정 사용 요구
- 기존 문장/복습/Collocation/별표 학습장 기능 유지.
- 뉴스 메뉴에서 한국시간(Asia/Seoul) 방문 날짜의 **전날 자정 종료 직전**까지 게시된 최신 **기사 5개**.
- 한국시간 전날 24:00 이후 게시된 기사는 제외. 게시 시각을 UTC로 받은 뒤 비교한다.
- 방문한 날짜 중 목록이 무작위로 바뀌면 안 된다. 첫 방문 시 선택한 다섯 기사 ID만 **현재 브라우저 localStorage에 오늘 날짜로** 기록; 다음 날 이전 날짜 기록 제거.
- 기사 본문 자체는 Supabase DB나 localStorage에 저장하지 않는다. 기사는 요청할 때 Guardian API에서 가져온다. URL과 기사 ID만 이용한다.
- 단어를 사용자가 더블클릭하거나 선택 → 외부 독립 사전 (dictionaryapi.dev) → 뜻풀이 후보/품사/사전 예문 → **기존 DB에 있는 Collocation만** 제공 → 별표 시 뉴스 암기노트 저장. 클릭만으로 저장하지 않는다.
- AI API 없음. 독립 레슨 예문에는 정의·예문과 주변 어휘의 공통 단어를 세는 Lesk 유사 방식의 자동 의미 추천을 사용. **추정치이지 정답 보증이 아니다.**

## 중요한 범위 구분
- Guardian Developer Open Platform API는 기사 본문 표시를 허용하지만, 등록 사이트용 키, 출처·로고·원문 링크·저작자·정정·광고 보존 및 24시간 콘텐츠 갱신/삭제 등의 조건이 있다.
- 동약관 6(g)에 텍스트·데이터 분석/마이닝, ML/AI 이용, 자동 처리에 대한 별도의 폭넓은 금지 조항이 있다. **기사 표시와 선택 단어 사전 패널을 시각적으로 분리한다는 것만으로 6(g)의 허가가 생기는 것은 아니다.**
- 따라서 기본 서버 설정에서는 `GUARDIAN_FULLTEXT_APPROVED`와 `GUARDIAN_CONTEXT_ANALYSIS_APPROVED`가 모두 false이다. 기사 목록/원문 링크를 우선 제공하고, Guardian 본문에 대한 자동 문맥 분석은 OFF. Guardian과 별도 확인하여 허용된 경우에만 각 플래그를 true로 설정한다.
- 사전 패널 자체의 문맥 자동 뜻 추정 기능은 사용자 작성/독립 라이선스 텍스트에서 구동하도록 별도 구현했다. Guardian 본문에서는 사용자가 선택한 **단어 한 개만** 독립 사전으로 조회하고 문맥 분석은 하지 않는다.
- 표시되는 Guardian 기사 원문은 변경/가공하지 않는다. 본문 임베드 모드에서도 iframe sandbox로 JS 실행을 막으며, embedded ads 동작 여부는 실사이트에서 검증 필요. 광고를 보존할 수 없으면 원문 복제를 활성화하지 말고 원문 사이트 링크 방식 유지.

공식 문서:
- API: https://open-platform.theguardian.com/documentation/
- Developer: https://open-platform.theguardian.com/access/
- 약관: https://www.theguardian.com/open-platform/terms-and-conditions
- 로고: https://www.theguardian.com/open-platform/logos
- Dictionary: https://dictionaryapi.dev/ (영어 뜻풀이) / https://en.wiktionary.org/ (원문·CC BY-SA)

## 프로그램 구성

- `frontend/assets/news.mjs`: 날짜 고정, 후보 필터, 표제어, 어휘 뜻풀이 유사도, 단어장 데이터 생성.
- `frontend/assets/news-client.mjs`: 독립 사전 GET, Guardian Edge Function POST 통신.
- `frontend/assets/app.mjs`/`styles.css`: 뉴스 목록/기사 보기/사전 패널/뉴스 단어 암기노트 UI.
- `supabase/functions/guardian-news/index.ts`: Guardian API proxy. 키는 서버에서만 사용, 503은 GUARDIAN_API_KEY 미설정. 502는 쿼터 또는 Guardian 서버 문제.
- `frontend/tests/news.test.mjs`, `tests/test_news_integration.py`: 회귀 검사.

## 실제 배포 및 사용 준비 (사용자가 최초 1회 해야 하는 일)
1. Guardian Open Platform에서 **U.come 사이트용 Developer API Key 발급**: https://open-platform.theguardian.com/access/ (개인 비상업 용도로 등록). 키는 채팅/공개 GitHub 파일에 적지 않는다.
2. Supabase 프로젝트 `bbewoaqalroekqywnuqc`의 **Edge Function Secrets**에서 `GUARDIAN_API_KEY`를 등록한다. 공개 코드는 원격 키 값을 읽지 않는다.
3. GitHub `YangJIwoon03/U.come` > Settings > Secrets and variables > Actions:
   - **Variables**: `SUPABASE_PROJECT_REF=bbewoaqalroekqywnuqc`, `NEWS_API_URL=https://bbewoaqalroekqywnuqc.supabase.co/functions/v1/guardian-news` (Pages workflow는 기본 URL 내장), 선택적으로 `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`는 클라우드 학습 기록 연동할 때 둘 다 지정한다.
   - **Secrets**: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`. Supabase CLI 자동 배포에만 사용하고 절대 채팅/공개 코드로 보내지 않는다.
4. GitHub Actions `Initialize Supabase database and study API`를 **수동 실행**한다. 정상 종료되면 `study-api`와 `guardian-news`가 함께 배포된다.
5. Supabase `guardian-news` Edge Function이 공개 POST(verify_jwt false)로 응답하고, Guardian 키·쿼터가 유효하면 목록이 나타난다. 기사 전문 표시는 이용 허가 확인 전에는 원문 링크만 제공한다.
6. GitHub Pages 배포 워크플로 `Test and deploy English Pattern Lab`을 실행한다.

## 데이터 보존/제약
- 뉴스 단어 암기노트는 `profile.starredNewsWords` 배열로 저장되고, 기존 Local/Supabase 프로필 스냅샷 저장 경로를 사용한다. 기존 사용자에게 필드가 없어도 초기화된다.
- 뉴스 기사 ID만 날짜별 localStorage에 저장한다. **동일 날짜 다른 브라우저/기기 간 똑같은 5개를 보장하는 글로벌 서버 스냅샷은 아직 없다.** 여러 사용자가 최초 방문하는 시점 차이에 따라 목록이 다를 수 있다. 모든 사용자에게 반드시 같은 목록을 보여주려면, Guardian 콘텐츠 24h 규정에 맞는 1일치(만료 처리되는) 서버 스냅샷이 별도로 필요하다.
- 단어 감지 기능은 영어 한 단어만 지원한다. 관용구 전체 선택은 추후 구조 확장 대상이다.
- Guardian API key, 실제 본문 광고 동작, 실기 네트워크·마이크·멀티기기 서버 동기화는 로컬 테스트만으로 보증할 수 없다.
