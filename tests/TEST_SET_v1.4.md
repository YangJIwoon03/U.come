# English Pattern Lab — 회귀 테스트 세트 v1.4

이 파일은 개발자가 웹사이트를 수정할 때 데이터·추천·학습 진행 규칙이 깨지지 않는지 점검하는 **테스트 목록**이다. 실제 영어 문장 콘텐츠는 `data/sentences/`에 있다.

| 시험 | 입력 / 상황 | 기대 결과 |
|---|---|---|
| 대표 문장 중복 | `I've been meaning to call you.` | 기존 문장 정확 중복 차단 |
| 같은 구조 다른 문장 | `You've been meaning to report it.` | `have_been_meaning_to` 패턴 중복 차단 |
| 같은 뜻 다른 구조 | `I don't live there anymore.` / `I no longer work there.` | 각각 유지 |
| B1 100개 | `seed_catalog.psv` | 문장 100개, 핵심 패턴 100개 |
| 25번 난이도 | `From what I understand, ...` | 난이도 46 |
| 85번 실용성 | `I won't be able to join tomorrow.` | 실용성 76 |
| 전체 실용성 | 100개 문장 | 평균 69.98, 최고 88, 90점 이상 0개 |
| 추천 가중치 | `recommendSentences` | 난이도 거리 1.25, 실용성 0.38 |
| 중복 추천 방지 | 이미 완료한 문장 | 신규 차시 추천에서 제외 |
| 차시 배정 보존 | JSON 본문 수정·순서 변경 | 진행 중인 5문장 ID 그대로 |
| 4차시 복습 | 1차시 완료 | 3차시 이전에 배운 5문장 듣기 |
| 진행 잠금 | 복습 하나라도 미완료 | 다음 차시 열리지 않음 |
| 3일/20일 | 복습 UI | YouGlish 듣기만, 빈칸·작문 없음 |
| 7일/50일 | 복습 UI | 상황 영작, 모범답안, 학습자 자기평가 |
| 별표 학습장 | 별표 여부 | 별표한 문장·Collocation만 표시 |
| 프론트엔드 데이터 | JSON 파일 | 점수 수정 후 새로고침 시 수정 점수 표시 |
| 사용자 | 이름만 등록·재접속 | 시험판은 브라우저 로컬 기록, Supabase는 미연동 |

자동 시험 명령:

```bash
python -m unittest discover -s tests -v
node --test frontend/tests/core.test.mjs
```

**주의:** YouGlish의 실제 임베드/속도 동작과 Supabase 서버 동기화는 별도 통합 검증이 필요하다. 자동 시험 통과만으로 실제 운영이 준비되었다고 해석하지 않는다.
