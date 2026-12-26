# English Pattern Lab v1.6 — 실제 배포 절차

## 상태 및 범위

- **프로젝트 코드:** 문장 JSON 100개, 프론트엔드, 이름 기반 Supabase Edge Function, SQL 마이그레이션까지 준비됨.
- **외부 계정:** GitHub 연결 계정 `YangJIwoon03` 확인. 프로젝트용 `English-Pattern-Lab` 저장소는 아직 없으므로 새로 생성해야 함.
- **배포 미완료:** GitHub Pages 실제 배포 및 Supabase 프로젝트 설치는 계정 내 작업이 필요하다. 실행 전 실제 URL을 확정해서 말하지 말 것.
- **학습 방식:** 3·20차시는 YouGlish 듣기만, 7·50차시는 상황 영작+자기평가. 데이터 100개는 불변; 30개는 승인 전 후보.

## 1. GitHub 저장소 만들기 — 사용자 작업 1

1. **<https://github.com/new>** 접속, GitHub 계정으로 로그인.
2. Owner: **YangJIwoon03**.
3. Repository name: **English-Pattern-Lab**.
4. **Public** 선택 (GitHub Free에서 Pages를 이용하기 위해).
5. `Add a README`, `.gitignore`, `license`는 선택하지 않고 **Create repository**.
6. 생성된 주소 `https://github.com/YangJIwoon03/English-Pattern-Lab`를 알려주면 연결된 GitHub 도구로 업로드할 수 있는지 확인 가능. 또는 프로젝트 `영어` 폴더의 `PUBLISH_TO_GITHUB_WINDOWS.bat`를 실행해 업로드할 수 있음. 개인 계정의 GitHub 로그인은 브라우저/Git Credential Manager를 통해 진행하며 비밀번호를 채팅으로 전달하지 않음.

## 2. GitHub Pages 설정 — 사용자 작업 2

저장소의 `Settings > Pages > Build and deployment > Source`를 **GitHub Actions**로 지정한다. 이미 `.github/workflows/deploy-pages.yml`을 포함했으므로 `main`에 push하거나 `Actions > Test and deploy English Pattern Lab > Run workflow`를 누르면 자동 검증 후 `frontend/`만 공개됨.

예상 기본 주소: **`https://yangjiwoon03.github.io/English-Pattern-Lab/`** (Pages가 성공한 후 실제 주소를 확인할 것). 처음에는 `local` 모드로 열리며 브라우저마다 저장된다.

## 3. Supabase 프로젝트 생성 — 사용자 작업 3

1. **<https://supabase.com/dashboard>**에서 본인 계정으로 로그인하고 무료 프로젝트를 생성한다.
2. **Project ref** (`xxxxxxxx`), **Project URL** (`https://xxxxxxxx.supabase.co`) 확인.
3. `Project Settings > API Keys`에서 `sb_publishable_...`로 시작하는 **publishable key**를 확인한다.
4. **데이터베이스 비밀번호나 secret key, service_role 키를 채팅으로 보내지 않는다.**

### 자동 Supabase 배포 (GitHub Actions 경로)

저장소 `Settings > Secrets and variables > Actions`에 아래 값을 등록한다.

| GitHub 설정 위치 | 이름 | 값 | 성격 |
|---|---|---|---|
| Variables | `SUPABASE_PROJECT_REF` | Supabase 프로젝트 ref | 공개 설정 |
| Variables | `SUPABASE_URL` | `https://<ref>.supabase.co` | 공개 설정 |
| Variables | `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | 브라우저 공개 가능 |
| Secrets | `SUPABASE_ACCESS_TOKEN` | Supabase 대시보드에서 발급한 개인 액세스 토큰 | **비공개, 채팅으로 보내지 말 것** |
| Secrets | `SUPABASE_DB_PASSWORD` | 새 프로젝트 생성 시 지정한 DB 비밀번호 | **비공개, 채팅으로 보내지 말 것** |

신규 Supabase 프로젝트에 대해 `Actions > Initialize Supabase database and study API > Run workflow`를 **한 번 실행**한다. 이 워크플로는 `supabase/migrations/`의 세 SQL 파일을 순서대로 적용한 후 `study-api` Edge Function을 배포한다. 처음 시작하는 **빈 프로젝트용**이다. 이미 SQL Editor에서 같은 스키마를 수동 설치했다면 DB 마이그레이션 이력과 충돌할 수 있으므로 무작정 실행하지 않는다.

이후 `Actions > Test and deploy English Pattern Lab > Run workflow`를 실행한다. Github Actions는 공개 URL과 publishable key를 이용해 공개용 `frontend/config.json`을 **supabase** 모드로 생성해 배포한다. **secret/service role 키는 정적 사이트에 포함하지 않는다.**

### Supabase CLI 수동 배포 (대체 경로)

GitHub Secrets 등록 대신 직접 로그인하고 싶다면 Node.js가 설치된 PC에서 `영어` 폴더를 터미널로 연 뒤 다음 명령을 순서대로 실행한다.

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --dry-run --remote
npx supabase db push --yes --remote
npx supabase functions deploy study-api --no-verify-jwt
```

위 명령의 `YOUR_PROJECT_REF`를 실제 ref로 치환하고 필요한 DB 비밀번호는 Supabase CLI의 안전한 프롬프트에서 직접 입력한다. 작업을 마친 뒤 GitHub Actions Variables에 URL과 publishable key를 설정하여 프론트엔드를 다시 배포한다.

## 4. 실제 작동 확인

배포된 웹 주소에서 회원가입(이름만) → 문장 별표 → 클라우드 저장 완료 확인 → 다른 기기에서 동일 이름 접속 → 별표·진도 확인 순서로 검사한다. Collocation `responsibility`에서 `take`와 `for` 등의 시범 관계도 확인한다.

CLI 점검(배포 후):

```bash
python scripts/check_live_site.py https://yangjiwoon03.github.io/English-Pattern-Lab/
```

테스트가 실제 브라우저, YouGlish의 재생 및 음성 녹음까지 모두 보증하는 것은 아니다. 3·20차시 YouGlish는 1배속 대체 가능.

## 주의

- 사용자가 요청한 **이름만으로 접속**을 유지한다. 이름을 아는 사람은 해당 기록을 열거나 바꿀 수 있음.
- YouGlish는 타사의 위젯이므로 실제 배포 주소에서 임베드 작동 여부를 별도로 확인해야 함. 임베드가 안 되면 외부 YouGlish 링크를 사용하도록 코드 작성.
- GitHub Pages는 정적 호스팅이며 Supabase 데이터베이스를 대신하지 않음.
- Github 저장소에는 기존 100개 문장과 승인 전 후보 30개, Supabase SQL과 Edge Function 코드가 보관되고, Pages에서 공개되는 파일은 `frontend/`의 정적 자산뿐임.
- 등록된 GitHub 계정에서 **새 저장소를 만들고 Pages 설정을 변경하는 도구**는 현재 대화에서 제공되지 않으므로 사용자가 위 버튼을 직접 조작해야 함. Supabase 계정 직접 조작 연결 역시 제공되지 않아 GitHub Actions 또는 CLI를 사용함.
