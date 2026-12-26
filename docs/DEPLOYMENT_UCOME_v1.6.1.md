# U.come 배포 절차 (English Pattern Lab v1.6.1)

## 확인된 GitHub
- 소유자: `YangJIwoon03`
- 저장소: `U.come` (`https://github.com/YangJIwoon03/U.come`)
- 공개 저장소. 2026-11-30 점검 시 비어 있음.
- 목표 Pages 주소: `https://yangjiwoon03.github.io/U.come/` (배포 성공 후 확인).

## 먼저 GitHub Pages 배포 (Supabase 없이 가능)

1. 바탕화면 `영어` 폴더를 백업한다.
2. `영어_개발프로젝트_v1.6.1_Ucome.zip`을 다운로드해 기존 `영어` 폴더에 덮어쓰기/병합한다.
3. `영어/PUBLISH_TO_GITHUB_WINDOWS.bat`을 더블클릭한다. Git for Windows가 설치되어 있어야 하며, 필요하다면 Git Credential Manager에서 브라우저로 로그인한다. **인증정보를 채팅에 공유하지 않는다.**
4. `https://github.com/YangJIwoon03/U.come`에서 소스 파일과 `.github/workflows/deploy-pages.yml`이 올라왔는지 확인한다.
5. `Settings > Pages > Build and deployment > Source`에서 **GitHub Actions**를 선택한다.
6. `Actions > Test and deploy English Pattern Lab`의 실행 결과를 확인한다. `main` push 시 자동 실행되며 첫 설정이 늦었다면 `Run workflow`로 다시 실행한다.
7. `https://yangjiwoon03.github.io/U.come/`에서 접속해 화면 확인. **이 단계에서는 `local` 모드로 각 브라우저에만 기록됨.**

## Supabase 무료 프로젝트 한도에 대한 선택지

- Supabase 무료 프로젝트는 Owner/Admin 기준으로 여러 조직을 합쳐 활성 프로젝트 2개가 한도다.
- 기존 미사용 무료 프로젝트 하나를 일시 중지하면 슬롯을 되찾아 신규 프로젝트를 만들 수 있다. Pause는 데이터 삭제가 아니지만 그 프로젝트 서비스는 중단된다. 사용 중인 프로젝트를 임의로 중지하지 않는다.
- 프로젝트 2개를 모두 사용 중이라면 하나에 학습용 테이블을 추가하는 대안도 있지만, `supabase/migrations/`가 현재 `public` 스키마에 고정돼 있으므로 충돌 위험을 검토/수정한 후에만 적용한다.
- 새 계정·무료 조직만 만드는 방식으로 동일 소유자의 활성 무료 프로젝트 제한을 피할 수는 없다.

## Supabase 새 프로젝트 확보 후 서버 동기화

원래 `docs/DEPLOYMENT_v1.6.md`의 Supabase GitHub Actions 배포 절차를 따른다.
1. Supabase 프로젝트를 생성한다.
2. GitHub Actions Variables에 공개 `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`를 입력한다.
3. Secrets에 `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`를 **GitHub 설정 화면에서 직접** 입력한다. 채팅에 비밀번호/서비스 키를 공유하지 않는다.
4. `Actions > Initialize Supabase database and study API`를 수동 실행하고 성공 여부를 확인한다.
5. Pages 배포 워크플로를 다시 실행하고 기기 간 동기화를 검사한다.

## 꼭 기억할 점
- GitHub Pages는 정적 파일만 제공하며, Supabase 없이 이름을 입력해도 기기간 진도 공유는 불가능하다.
- 현재 GitHub 연결 도구는 쓰기 권한이 있지만 모델의 컨테이너 폴더 전체를 GitHub에 한 번에 올리는 인터페이스는 없다. 준비된 Windows 업로드 스크립트를 사용할 수 있다.
- 최초 외부 배포 전 YouGlish 임베드, 모바일 녹음, 복습 일정, 사용자 저장 동기화를 실제 브라우저에서 확인한다.
