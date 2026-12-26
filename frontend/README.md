# English Pattern Lab 프론트엔드 v1.5

HTML/CSS/JavaScript로 작성한 **정적 웹앱**. Node 의존성이 없는 브라우저 실행 파일이며 `assets/core.mjs`에 학습 규칙을 분리해 두었습니다.

## 사용 방법

프로젝트 최상위에서 `RUN_LOCAL_WINDOWS.bat` 실행 또는 `frontend`로 이동해 `python -m http.server 8000`을 실행한 뒤 <http://localhost:8000> 방문.

`config.json`의 `mode`에 따라 저장 방식이 결정됩니다.

- `local` (기본): 브라우저 로컬 시험 모드. Supabase 불필요.
- `supabase`: Supabase Edge Function과 연결하여 **이름 기반 서버 동기화**. URL, 공개 publishable/anon key를 채워야 하며 SQL과 Function을 배포해야 함. 상세: `../docs/SETUP_SUPABASE_v1.5.md`.

## 구현된 기능

- 새 문장 5개 추천, 난이도·실용성 표시, 실용성 가중치 0.38
- `patternKey` 기반 중복 검사, 차시 고정 배정, 이전 학습 문장 제외
- 3·20차시 YouGlish 듣기만 / 7·50차시 상황 영작과 자기 판단
- YouGlish 위젯과 외부 링크 대안, 0.85× 시도(미지원 시 일반 재생)
- 웹 브라우저 마이크 녹음과 자기 음성 듣기
- Collocation 양방향 확장 그래프, 뜻/예문/점수; local 시범 JSON 또는 Supabase 조회
- 문장/Collocation 별표 학습장
- 서버 모드에서 저장 버전 비교 및 다른 기기 변경 시 충돌 감지
- 저장 실패 시 재시도와 동일 기기의 미전송 변경사항 복구 시도

## 데이터 편집

직접 shards를 수정하기보다는 `../data/sentences/seed_catalog.psv`를 수정 후 프로젝트 최상위에서 `python scripts/build_sentences.py`를 실행하세요. 원문이나 번역, 점수는 같은 ID로 편집할 수 있지만, 다른 표현 구조로 교체하면 새 ID를 써야 합니다. 미승인 후보는 `../data/sentences/candidates/`에만 보관됩니다.

## 자동 테스트

```bash
node --test tests/*.test.mjs
```

## 명확한 제약

- 아직 **실제 Supabase 계정에 배포되지 않은 구현 코드**입니다.
- 100개 문장은 원어민 최종 검수 전, 30개 후보도 검수 전입니다.
- Collocation 원본 빈도 실측 전의 편집 시범 데이터가 기본입니다.
- YouGlish는 외부 동영상 플랫폼의 이용 가능 여부에 영향을 받습니다.
- 로컬 시험 모드에서 만든 기록은 Supabase 모드로 자동 이전되지 않습니다.
- 장기적으로 학습 문장 1만 개에 도달하면 서버 저장 형식을 증분 기록 기반으로 옮길 필요가 있습니다.

기술 QA 결과 및 미완료 검증 범위: `../docs/QA_REPORT_v1.5.md`.
