# English Pattern Lab v1.5 — Supabase 연결 가이드

이 프로젝트는 이메일, 비밀번호, PIN 없이 **사용자 이름만** 입력합니다. 같은 이름으로 다른 기기에서 로그인하면 동일한 서버 학습 기록을 읽습니다. 이름은 본인 인증이 아니라는 점을 알고 사용하는 **개인·소규모 시제품**입니다.

## 0. 지금 바로 실행할 수 있는 모드

`frontend/config.json`의 기본값은 `"mode":"local"` 입니다. 이 경우 Supabase 없이 실행 가능하고 기록은 **해당 브라우저에만** 저장됩니다. 서버 동기화가 필요할 때 아래 단계를 수행하세요.

## 1. Supabase 프로젝트 준비

1. <https://supabase.com/dashboard>에 로그인하고 새 프로젝트를 생성합니다.
2. 프로젝트 설정에서 **Project URL** (`https://...supabase.co`)을 확인합니다.
3. **Publishable key** (`sb_publishable_...`, 또는 기존 프로젝트의 공개 anon key)를 확인합니다. 이는 프론트엔드에 사용할 공개 키입니다. **secret/service_role 키는 웹 파일에 넣지 않습니다.**

## 2. SQL Editor에서 스키마 작성

**새 프로젝트인 경우 다음 순서대로 한 번씩 실행**합니다.

1. `supabase/001_schema.sql` — 사용자, 차시, 복습, 별표, Collocation 테이블 구조
2. `supabase/002_collocations_seed.sql` — 24개 시범 연결 및 학습 표현 자료
3. `supabase/migrations/003_name_only_snapshots.sql` — `user_snapshots` 테이블 및 안전한 버전 비교 저장 함수

기존 v1.4에서 001/002를 실행했다면 **003만 추가 실행**하세요. 이전 SQL의 `CREATE POLICY`는 재실행 시 같은 정책 이름으로 오류가 날 수 있습니다.

v1.5에서는 사용자 진행 데이터의 **단일 원본은 `user_snapshots`의 JSONB 스냅샷**입니다. 001에서 만들었던 `study_sessions`, `session_sentences`, `sentence_reviews`, `starred_*` 테이블은 후속 정규화 작업을 위해 보관하지만 v1.5에서는 직접 쓰지 않습니다. 따라서 같은 상태를 두 곳에 중복 저장하는 구조가 아닙니다.

## 3. Supabase Edge Function 배포

`영어` 폴더를 터미널로 연 뒤, Supabase CLI가 없다면 `npx` 방식으로 사용할 수 있습니다. Node.js가 필요합니다.

```bash
npx supabase login
npx supabase link --project-ref PROJECT_REF
npx supabase functions deploy study-api --no-verify-jwt
```

`PROJECT_REF`를 자신의 프로젝트 참조 ID로 바꾸세요. 서버 코드: `supabase/functions/study-api/index.ts`.

`supabase/config.toml`에 `verify_jwt = false`를 설정한 이유는 **이 앱이 Supabase Auth를 사용하지 않고 이름만 받기 때문**입니다. 브라우저에서 직접 service_role 키를 사용하지 않습니다. 함수 실행 환경의 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`는 Supabase가 제공하는 서버 측 기본 환경 변수입니다. 필요하면 프로젝트의 함수 설정에서 변수 유무를 확인하세요.

> **주의:** 사용자 이름을 아는 누구나 해당 계정의 기록에 접근할 수 있습니다. 이는 요청에 따른 의도된 사양이며, 사용자 인증을 제공하는 방식으로 설명해서는 안 됩니다. 서비스 키를 브라우저에 넣는 것은 허용하지 않습니다.

## 4. 프론트엔드 연결

`frontend/config.json` 파일을 아래와 같이 수정합니다.

```json
{
  "mode": "supabase",
  "supabaseUrl": "https://PROJECT_REF.supabase.co",
  "publishableKey": "sb_publishable_여기에_본인_공개키",
  "apiFunction": "study-api"
}
```

`PROJECT_REF`와 공개키를 실제 값으로 바꾸세요. 파일 자체를 HTTP로 제공하므로 서버 모드를 바꾸기 전에 브라우저를 새로고침하세요.

## 5. 실행

Windows에서는 `RUN_LOCAL_WINDOWS.bat`를 더블클릭합니다. 수동 실행도 가능합니다.

```bash
cd frontend
python -m http.server 8000
```

브라우저 주소: <http://localhost:8000>

## 6. 연결 확인

1. 새 이름으로 회원가입합니다.
2. 문장 하나에 별표를 하고 상단에 **클라우드 저장 완료**가 뜨는지 봅니다.
3. 다른 브라우저/기기에서 같은 이름으로 **기존 사용자** 접속합니다.
4. 별표와 학습 진행 상태가 일치하는지 확인합니다.
5. Collocation 메뉴에서 `responsibility`를 검색해 왼쪽 `take` 등 연결이 뜨는지 확인합니다.
6. 두 기기에서 동시에 같은 기록을 수정하면 이전 버전의 덮어쓰기가 중단되고 충돌 안내가 표시되는지 확인합니다.

## 7. 문제 해결

| 증상 | 점검 |
|---|---|
| 회원가입 직후 오류 | SQL 001 및 003 실행 여부, Edge Function 배포 상태 |
| HTTP 401 / Forbidden | `--no-verify-jwt` 배포 / Functions 설정 확인 |
| 서버 환경 변수 오류 | 함수 내부 `SUPABASE_URL` 및 서버 전용 `SUPABASE_SERVICE_ROLE_KEY` 확인 |
| Collocation 빈 지도 | SQL 002 실행 여부 확인 |
| 화면에는 기록이 있지만 클라우드 저장 실패 | 상단 상태 표시 확인 및 저장 재시도 |
| 다른 기기 수정 감지 | 먼저 최신 기록을 새로 불러오고 수정 내용을 검토. 자동 덮어쓰기는 하지 않음 |

브라우저에서 전송 대기 중 갑자기 닫혀도, 동일 기기에서 다시 접속할 때 서버 버전이 바뀌지 않았다면 미전송 변경사항을 재전송합니다. 다른 기기에서 먼저 수정한 경우 무리하게 병합하지 않습니다.

## 8. 운영 이전에 남은 점

- **실제 Supabase 프로젝트에 SQL/Function을 배포하고 E2E 테스트하는 작업**은 프로젝트 주소와 계정 접근이 있어야 합니다. 현재 전달하는 파일만으로는 원격 서버에 자동 생성되지 않습니다.
- 장기 목표인 10,000개 이상의 문장을 처리할 때는 현재의 JSON 스냅샷 전체 저장 방식을 **정규화된 증분 기록 저장**으로 이전하는 것이 성능상 좋습니다. 001 스키마에 기본 테이블 구조를 미리 마련했습니다.
- Collocation 데이터는 아직 24개 시범 연결입니다. 실제 코퍼스 빈도를 측정해 추려야 합니다.
- 기존 브라우저 시험 모드에 저장된 진도는 **Supabase 모드로 자동 이전되지 않습니다**. 마이그레이션 도구는 별도 작업입니다.

공식 문서:
- <https://supabase.com/docs/guides/functions/quickstart>
- <https://supabase.com/docs/guides/functions/auth>
- <https://supabase.com/docs/guides/functions/cors>
- <https://supabase.com/docs/guides/functions/secrets>
