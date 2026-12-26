# English Pattern Lab — v1.5 테스트 시나리오

## 자동 검증

```bash
python -m unittest discover -s tests -v
node --test frontend/tests/*.test.mjs
python scripts/validate_candidates.py
python scripts/promote_candidates.py --keys didnt_get_around_to,slip_my_mind
```

마지막 명령은 **dry run**이며 운영용 100개 JSON을 수정하지 않습니다.

## 기능 검증 항목

- 이름만 입력해 신규 계정 생성, 다른 이름으로 가입, 중복 이름 거절
- 같은 이름으로 다른 브라우저/기기에서 기존 학습 내역 불러오기
- 5개의 새 문장 모두 완료하기 전 다음 차시 이동 불가
- 4차시에 1차시 문장 5개의 3차시 복습 발생
- 8차시에 1차시 문장의 7차시 복습 발생
- 21차시에 1차시 문장의 20차시 복습 발생
- 51차시에 1차시 문장의 50차시 복습 발생
- 3·20차시는 **오직 YouGlish 듣기**이며 빈칸 문제 없음
- 7·50차시는 **상황형 영작 및 모범 답안 확인 후 직접 판단**
- 핵심 문장 대신 `youglishQuery`로 검색(문장 전체 검색 아님)
- YouGlish 0.85배속이 불가능하면 1배속으로 학습 진행 가능
- 녹음 파일은 브라우저에서만 재생/삭제되고 업로드되지 않음
- 문장과 Collocation은 **별표한 항목만** 학습장에 표시
- Collocation에서 `responsibility` 중심의 앞단어와 뒷단어 방향성 유지
- SQL 002 삽입 전후 Collocation 데이터 구분
- 한 기기에서 변경된 기록을 다른 기기가 이전 버전으로 덮어쓰지 못함
- 클라우드 네트워크 오류 시 저장 실패를 숨기지 않음, 재시도 표시
- 저장 대기 후 빠른 브라우저 종료 시 동일 기기 재접속 복구 시도
- 문장 내용 편집 후 기존 문장 ID와 학습 기록이 유지됨
- 승인 전 후보 30개는 실제 문장 100개 manifest에 섞이지 않음

## 검증 경계

자동으로 실행한 JavaScript 및 Python 단위 테스트와 API 호출 시뮬레이션은 실제 Supabase 서버의 정상 작동을 증명하지 않습니다. 이 실행 환경에서는 헤드리스 브라우저가 localhost 접근을 관리자 정책으로 차단하여 웹 화면 자동 클릭 검증에 성공하지 못했습니다. 브라우저 실기 테스트와 원격 서버 배포는 추후 환경에서 해야 합니다.
