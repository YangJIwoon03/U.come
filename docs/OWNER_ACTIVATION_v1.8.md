# English Pattern Lab: 최초 서버 활성화 (v1.8)

GitHub Pages는 배포됐지만 Supabase DB/함수 배포는 아직 검증되지 않았다.

## 계정 소유자 전용 단계

1. https://bonobo.capi.gutools.co.uk/register/developer 에서 U.come 사이트용 Guardian Developer Key 신청. 개인 명의, 유효한 이메일, 명시적인 약관 동의가 필요한 서비스라 개발 보조자가 임의로 발급하거나 약관에 동의할 수 없다. 사이트 URL: https://yangjiwoon03.github.io/U.come/
2. https://github.com/YangJIwoon03/U.come/settings/secrets/actions 에서 세 가지 **Repository Secrets** 등록:
   - SUPABASE_ACCESS_TOKEN: https://supabase.com/dashboard/account/tokens 에서 발급
   - SUPABASE_DB_PASSWORD: Supabase 프로젝트 데이터베이스 비밀번호
   - GUARDIAN_API_KEY: U.come 사이트에 등록한 Guardian Developer Key
   채팅, 공개 코드, 이슈에 값 자체를 게시하지 않는다.
3. https://github.com/YangJIwoon03/U.come/actions/workflows/deploy-supabase.yml 에서 Run workflow를 실행한다. 한 번에 DB migrations, study-api, guardian-news, Guardian 서버 비밀키가 배포된다.
4. 다기기 학습 진도를 사용하려면 https://github.com/YangJIwoon03/U.come/settings/variables/actions 에 공개 값 두 개 설정:
   - SUPABASE_URL = https://bbewoaqalroekqywnuqc.supabase.co
   - SUPABASE_PUBLISHABLE_KEY = Supabase의 브라우저 공개용 publishable key
   이후 https://github.com/YangJIwoon03/U.come/actions/workflows/deploy-pages.yml 에서 Run workflow. 로컬 진도는 자동으로 클라우드로 이전되지 않으니 주의.

서비스 URL: https://yangjiwoon03.github.io/U.come/
Supabase Project Ref: bbewoaqalroekqywnuqc

## Guardian 이용약관
https://www.theguardian.com/open-platform/terms-and-conditions
Developer 키는 소유자·등록 사이트에 귀속되고, 기사 본문 보존/표시/광고 규정 및 6(g) 자동 처리 금지에 따르는 조건이다. 기사 원문에 대한 문맥 분석·원문 복제 게시 기능은 별도 허가가 명확해지기 전까지 OFF. 문의: licensing@theguardian.com.
