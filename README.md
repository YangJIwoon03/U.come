# English Pattern Lab v1.8 server deployment readiness

Published GitHub Pages is separate from Supabase backend activation. See [owner activation steps](docs/OWNER_ACTIVATION_v1.8.md). Article full-text processing remains disabled pending permission.

---

# English Pattern Lab — v1.6 (deploy-ready)

**목표:** *I've been meaning to call you.*처럼 쉬운 어휘지만 한국어 화자가 바로 떠올리기 어려운, 자연스럽고 다양한 상황에 응용 가능한 영어 표현 학습. 평가보다 표현 활용 중심.

## 현재 상태

- **프론트엔드**: 이름 기반 접속, 문장 5개/차시, 난이도·실용성, YouGlish 핵심 표현 검색, 브라우저 녹음, 복습, 별표 학습장, Collocation 시범 탐색.
- **복습**: 3·20차시는 YouGlish 듣기만, 7·50차시는 상황 영작+모범답안 자기평가. 메뉴의 '일'은 날짜가 아니라 학습 차시.
- **콘텐츠**: 출발용 B1 문장 100개 운영용 JSON, B1+/B2 표현 후보 30개는 승인 대기(운영 추천 제외).
- **저장**: 처음에는 브라우저 로컬, Supabase 환경을 연결하면 이름으로 재접속하여 서버에 진도 저장. 이름은 인증이 아니며 타인이 같은 이름을 입력해 접근할 수 있음.
- **코퍼스**: Collocation 24개 관계는 시범 편집 데이터. 통계 검증 결과가 아님.
- **배포**: GitHub Pages 및 Supabase GitHub Actions 설정 작성. 실제 원격 공개 배포는 **전용 GitHub 저장소와 Supabase 프로젝트를 아직 만들지 않아 미완료**.

## 실행

Windows에서 `RUN_LOCAL_WINDOWS.bat`를 실행하거나:

```bash
cd frontend
python -m http.server 8000
```

브라우저: http://localhost:8000

## 배포

**[배포 안내서 v1.6](docs/DEPLOYMENT_v1.6.md)** 를 먼저 확인. 사용자 GitHub 계정 `YangJIwoon03`을 연결한 것은 확인했지만, 이 프로젝트의 저장소와 Supabase 프로젝트는 아직 생성되어 있지 않음.

- GitHub Pages 자동 배포: `.github/workflows/deploy-pages.yml`
- Supabase 신규 프로젝트 수동 초기화 Actions: `.github/workflows/deploy-supabase.yml`
- GitHub 업로드 보조 스크립트: `PUBLISH_TO_GITHUB_WINDOWS.bat`
- 정적 배포물 생성: `python scripts/build_static_site.py` (`dist/site/`)
- 배포 후 작동 점검: `python scripts/check_live_site.py https://<user>.github.io/<repo>/`

서버 secret 키는 브라우저에 넣지 않음. 사용자에게 secret/DB 비밀번호를 채팅에 전송하라고 요청하지 않음.

## 자동 테스트

```bash
python -m unittest discover -s tests -p 'test_*.py' -v
node --test frontend/tests/*.test.mjs
python scripts/build_static_site.py
```

## 데이터 수정

- 편집 원본 `data/sentences/seed_catalog.psv`, 생성: `python scripts/build_sentences.py`
- 문장 ID와 `patternKey`는 고정. 같은 문법 표현에서 주어·목적어만 바꾼 중복 문장은 제외.
- 난이도 기준: 구조 40%, 의미·뉘앙스 25%, 전체 문법 20%, 어휘 15%.
- 실용성은 초반 과도한 고득점을 하향 조정. 추천 실용성 가중치 0.38.
- 검수 후보: `data/sentences/candidates/REVIEW_QUEUE.md`; 사용자 승인 후에만 운영용 데이터 승격.

## 문서

- [최신 개발 지침](docs/PROJECT_INSTRUCTIONS_v1.6.md)
- [배포 안내](docs/DEPLOYMENT_v1.6.md)
- [QA](docs/QA_REPORT_v1.6.md)
- [점수 기준](docs/SCORING_GUIDE_v1.4.md)
- [이전 Supabase 가이드](docs/SETUP_SUPABASE_v1.5.md) (v1.6 최신 배포 가이드 우선)

이 환경에서는 사용자의 Windows 바탕화면 `영어` 폴더를 직접 수정할 수 없으므로 ZIP 파일을 내려받아 병합해야 함.
