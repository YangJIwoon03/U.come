# Guardian 기사 전문 표시 — v1.9 (2026-12-27)

## 상태와 이용권
- 등록 사이트 U.come의 Guardian Developer API 키로 5개 기사 목록과 기사 본문을 요청한다.
- Guardian Open Platform Developer는 **비상업적 등록 사이트**에서 API가 제공한 기사 원문 표시를 허용한다. 출처/로고/원문 링크/전체 headline, byline, copyright notice, 정정, 외부 링크, 제공된 광고와 분석 코드를 보존해야 한다.
- **중요: API 키를 받았다고 해서 ML/텍스트 마이닝/자동 문맥 분석/기사 가공까지 승인된 것은 아니다.** 해당 기능은 비활성화한다.
- 원문과 함께 제공된 HTML·광고·링크·임베드를 삭제하거나 수정하지 않는다. 별도의 원문 문서(스크립트 실행 가능한, 다른 출처의 sandbox iframe)에 그대로 넣는다. 외부 광고·분석이 실제로 작동하는지는 실기 테스트가 필요하며, 허용되지 않는 콘텐츠는 원문 링크로 대신 열어야 한다.
- 페이지 밖에서 기사 본문을 수집·저장·번역·재가공하지 않는다. 브라우저 임시 메모리는 23시간 내 지우고, 서버에서는 보관하지 않는다.
- 사용자가 직접 선택한 **영어 단어 1개**만 iframe postMessage로 사전 패널에 전달한다. 주변 기사 문맥·본문을 전송하지 않는다. 독립 사전의 정의와 예문만 표시한다. 저장되는 암기노트에는 선택한 사전 뜻풀이/출처 링크만 들어가며 기사 문장은 없다.

약관: https://www.theguardian.com/open-platform/terms-and-conditions (2,5,6,7,8조)
API 접근: https://open-platform.theguardian.com/access/
로고: https://www.theguardian.com/open-platform/logos

## 배포
- 서버: Supabase Edge Function guardian-news, 서버 Secret `GUARDIAN_API_KEY`, `GUARDIAN_FULLTEXT_APPROVED=true`, `GUARDIAN_CONTEXT_ANALYSIS_APPROVED=false`. 등록 사이트의 라이선스 조건을 실제로 충족하는 범위에서만 true로 유지.
- 프런트: `frontend/assets/guardian-frame.mjs`의 독립 sandbox iframe + `frontend/assets/app.mjs`. allow-scripts 사용, allow-same-origin 금지. 원문 HTML을 그대로 사용하고 script/ads/analytics 노드를 필터링하지 않는다.
- 검증: GitHub Actions의 정적 통합/단위 테스트 + API 실기 조회, 본문/미디어/광고·분석이 정상 작동하는지 실제 브라우저에서 확인.

## 남은 제한
- Guardian 광고/분석 코드가 sandbox의 불투명 출처에서 정상 작동하는지는 실기 검증 필요.
- 기사 최초 방문 때의 5개 ID는 **브라우저별** 고정이다. 기기/사용자 전체의 동일 목록 고정은 구현되지 않았다.
- 원문에 포함된 타사 자료에 별도 사용 제한이 있다면 표시하지 않고 원문 링크를 사용한다.
