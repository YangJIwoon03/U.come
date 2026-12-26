# English Pattern Lab v1.6 QA

## 실행 결과

- Python unittest: **24 passed**, 0 failed (`tests/test_*.py`)
- Node test: **7 passed**, 0 failed (`frontend/tests/*.test.mjs`)
- `python scripts/build_static_site.py`: 성공, `dist/site`에 프론트엔드만 생성
- 민감키 보호: `sb_secret_...` 형식이 정적 사이트 설정에 들어가면 빌드 실패
- DB migration 파일: 3개, timestamp 이름, 정렬 검증 통과
- 기존 100개 문장/점수/미승인 30개 후보: 유지

## 실제로 검증하지 못한 것

- **공개 GitHub Pages URL**: 전용 GitHub 저장소 미생성, 따라서 아직 없음
- **Supabase 프로젝트 실DB**: 사용자의 프로젝트와 서버 접근 정보가 없어 배포 미실행
- **YouGlish 임베드/마이크**: 실서비스 도메인에서 브라우저 상호작용 미검증
- **브라우저 자동 클릭 QA**: Chromium `Page.goto`가 `net::ERR_BLOCKED_BY_ADMINISTRATOR`로 차단되어 완료하지 못함
- 테스트는 SQL과 Deno Edge Function의 실제 런타임 성공까지 보장하지 않음

## 배포 후 점검

1. GitHub Actions Pages workflow 녹색 통과 및 실제 웹 URL 접속
2. 사이트 상단에 클라우드 저장 완료 표시
3. 이름 등록·재접속·다기기 진도 동기화
4. 3/20 YouGlish, 7/50 상황 영작, 마이크 녹음
5. Collocation `responsibility` 좌우 연결
6. `python scripts/check_live_site.py <https://웹주소/>` 실행
