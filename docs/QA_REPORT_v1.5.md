# v1.5 검증 보고서 — 2026-11-30

## 성공

- Python unittest **19개** 통과: 문장 100개 ID/패턴 고유성, 30개 후보 중복 및 검수 격리, 점수 범위/이력, Collocation 데이터 무결성, logDice 계산 확인.
- Node.js 내장 테스트 **7개** 통과: 기존 100문장 추천, 신규 문장 중복 방지, 3/7/20/50 차시 복습, **51차시까지 신규 문장 255개 중복 없이 진행**(별도 합성 데이터), 서버 API 전송 구조, 버전 충돌 및 저장 재시도.
- `node --check`로 `app.mjs`, `core.mjs`, `remote.mjs`, `sync.mjs` JavaScript 문법 점검.
- 정적 로컬 HTTP 서버의 `/`, `/config.json`, `/assets/app.mjs`, `/assets/remote.mjs`, `/assets/sync.mjs`, `/data/sentences/manifest.json`, `/data/collocations/editorial_seed.json`이 **HTTP 200**을 반환함.
- TypeScript 구문 점검: 일반 tsc는 Deno 전용 전역 `Deno`와 `npm:` URL 의존성의 타입을 찾지 못했으나, 별도의 TS 파싱 구문 오류는 보고되지 않았음. 실제 Deno 런타임 검증으로 간주하지 않음.
- 기존 실제 학습 문장 100개는 수정하지 않았고, B1+/B2 검수 후보 30개는 실제 추천 데이터에서 격리되어 있음.

## 미완료 / 현재 환경의 제약

- 이 실행 환경의 Chromium이 로컬 URL과 파일 URL 탐색을 `net::ERR_BLOCKED_BY_ADMINISTRATOR`로 차단했으므로 **새 프론트엔드의 실제 브라우저 클릭 검증은 완료하지 못함**. 자동 브라우저용 테스트 시나리오 스크립트는 `tests/browser_smoke_v15.py`에 남겨둠.
- Supabase 사용자의 실제 프로젝트 접근 권한/키가 없어서 SQL 마이그레이션, Edge Function 배포, 서버 저장 E2E는 완료하지 못함.
- 사용자 마이크 사용 허용, YouGlish 위젯 재생/속도와 실제 네트워크 차단 여부는 기기/브라우저에서 검증해야 함.
- 실제 외부 코퍼스는 입력되지 않았음. logDice 도구는 측정 파일에 대한 준비만 완료됨.

## 직접 실기 테스트

1. `RUN_LOCAL_WINDOWS.bat` 실행, 이름 입력 후 신규 5문장 학습 및 별표/복습 확인.
2. `docs/SETUP_SUPABASE_v1.5.md`에 따라 SQL/Edge Function 배포.
3. `frontend/config.json`을 `supabase`로 설정한 후 이름으로 가입·재접속, 두 기기 동기화 확인.
4. 다른 기기에서 기록을 먼저 바꾼 뒤 충돌 안내 확인.
5. YouGlish 재생 및 녹음 허용/재생/중단 확인.
