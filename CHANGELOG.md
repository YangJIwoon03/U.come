# Changelog

## v1.5 — 서버 저장 기반 코드 및 B1+/B2 후보 데이터 준비

- 기존 문장 100개, 난이도·실용성 점수, ID, 리뷰 문제 **변경 없음**.
- Supabase Edge Function `study-api`, 스냅샷 SQL 마이그레이션 및 서버 저장 클라이언트 코드 추가.
- 이름만으로 계정 생성/재접속. 등록 이름 유일성은 기존 DB unique 제약으로 보장.
- 서버 저장 성공·실패·충돌 상태 표시, 저장 재시도 및 단일 기기 미전송 데이터 복구 시도.
- Collocation 탐색에서 Supabase 서버 데이터를 불러오는 코드 구현. SQL 002 적용 필요.
- 신규 문장 후보 30개를 검수 대기 파일로만 생성; 추천 JSON에는 포함하지 않음.
- 후보 패턴 중복 검사 / 명시적 승인 후 추가하는 스크립트 구현.
- 실측 TSV 코퍼스 빈도 입력 시 logDice 후보를 계산하는 분석 스크립트 작성(실제 코퍼스 데이터는 아직 없음).
- 차시 1~51에 대한 신규/복습 게이트 스트레스 테스트 및 서버 저장 충돌 단위 테스트 추가.
- 최신 가이드, Windows 배치 실행 파일 추가.
- **미완료:** 실제 Supabase SQL/Function 배포, 실제 브라우저 및 크로스 디바이스 테스트, 공개 웹 배포.

# Changelog

## 2026-11-30 — v1.4 / 점수 보정·추천 조정·자료 정리
- 기존 100문장(원문·패턴 ID·복습 문제) 유지.
- 25번 난이도 52→46. 난이도 평가 준칙: 핵심 구조 40%, 의미·뉘앙스 25%, 전체 문장 문법 20%, 어휘 15%.
- 실용성 평균 81.89→69.98, 범위 54–96→42–88, 85번 93→76. 기존 값 보존 및 변경표 CSV 추가.
- 추천 알고리즘 실용성 가중치 0.34→0.38(난이도 거리 1.25 그대로).
- JSON 생성 시 `frontend/data/sentences`까지 자동 동기화. PSV `cefr` 열로 B1/B2/C1별 JSON 자동 생성 지원.
- 전체 개발 지침 v1.4, 점수 평가 지침, 회귀 테스트 목록, 자동 테스트 추가.
- 더 어려운 B1+/B2 초입 문장 확장 계획만 기록. 사용자가 예시로 언급한 카페/택시 문장은 추가하지 않음.


## 2026-11-30 — v1.2 / 초기 데이터 생성
- YouGlish 0.85배속 미지원 시 1배속을 그대로 사용하도록 확정.
- 회원가입 및 재접속은 이름만 사용하는 현재 요구사항을 유지하며 PIN 논의를 보류.
- 같은 핵심 패턴의 다양한 문장을 별개의 신규 학습 항목으로 등록하지 않는 규칙 확정.
- B1 출발용 **100개 서로 다른 핵심 패턴**과 7·50차시 상황 기반 영작 문제, 모범답안을 JSON으로 생성.
- 문장 IDs를 `patternKey` 기반으로 고정하고 중복 검사 및 데이터 품질 테스트 추가.
- Collocation은 코퍼스 통계가 없는 소규모 편집 시범 데이터로만 시작. 실제 빈도라는 오표시 방지.
- Supabase SQL 스키마와 시험 데이터 삽입 SQL 준비. 실제 DB 연결/배포는 아직 수행하지 않음.

## v1.3 — 브라우저 학습 프로토타입

- `frontend/`에 실행 가능한 정적 프론트엔드 추가. 원본 100문장 데이터는 변경하지 않음.
- `manifest.json`을 이용해 문장 JSON 4개를 불러오고 난이도·실용성 및 핵심 YouGlish 검색어 표시.
- 동적 추천, 고유 ID 기반 차시 문장 고정, 신규 학습 중복 차단, 3·7·20·50차시 복습, 차시 진행 잠금 구현.
- YouGlish 공식 임베드 API 연동 시도(0.85x 3회 + 1x 1회; 재생 속도 미지원 시 1x 대안), 외부 링크, 브라우저 녹음/재생 UI 구현.
- Collocation 시범 탐색 그래프, 영영 정의·예문, 별표 학습장 구현.
- **중요:** Supabase 프로젝트가 연결되지 않았으므로 이름/진도 기록은 브라우저 로컬 시험 모드로 제공됨.
- Node 문장·진도 단위 테스트, Chromium 시험에서 신규 학습·잠금·복습·별표·그래프 동작 확인.

## v1.6 — GitHub Pages + Supabase 운영 배포 준비

- GitHub Pages Action(`.github/workflows/deploy-pages.yml`) 추가: 검증 후 웹용 파일만 공개.
- Supabase 수동 배포 Action(`.github/workflows/deploy-supabase.yml`) 추가: 새 프로젝트 migration + study-api.
- timestamp migration 정렬(기존 역사 SQL은 `supabase/manual_sql` 보관), 신규/레거시 server 키 환경 변수 fallback.
- 정적사이트 안전 빌드와 secret key 차단(`scripts/build_static_site.py`).
- Windows GitHub 업로드 보조 배치(`PUBLISH_TO_GITHUB_WINDOWS.bat`).
- 배포 검증기(`scripts/check_live_site.py`), 단계별 배포 안내서, QA 보고.
- 기존 문장 100개/점수/고유 ID 및 승인 대기 30개 유지. 기능·복습 정책 변경 없음.
- Python 단위 테스트 24개, Node 7개 통과. 실배포 및 실제 브라우저/DB 연결은 미검증.

## v1.6.1 (2026-11-30)
- 실제 생성된 GitHub 저장소 `YangJIwoon03/U.come`로 Windows 배포 스크립트 업데이트.
- Supabase 무료 프로젝트 2개 제한과 우회 없는 해결 경로, GitHub Pages 우선 로컬 모드 배포 안내 추가.
- 문장 100개·점수·핵심패턴·프론트엔드 로직·기존 SQL 데이터 불변.

## v1.8 — 2026-12-26
- Updated Supabase deploy workflow for CLI v3, project ref fixed, `--remote`/`--yes` added.
- Automatically syncs optional Guardian key from GitHub Secret to Supabase server Secret.
- Guardian original article contextual analysis and full-text publishing still disabled pending license clearance.
- Existing sentence corpus and learning progression unchanged.
