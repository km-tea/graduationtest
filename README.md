# 초졸 검정고시 풀이 (Netlify + Neon + GitHub)

학생이 이름을 입력하고 문제를 풀어 제출하면 **서버에서 채점**하고 결과를 **Neon(Postgres)** 에 저장합니다.
교사는 **교사용 탭**에서 교사 코드를 입력해 학생별 성적, 문항별 정답률, 제출 기록을 봅니다.

```
public/                 화면(index.html), 문항 이미지(img/), 공통 지문 목록(passages.json)
netlify/functions/      서버 코드 (정답표는 여기에만 있어 학생 화면에 노출되지 않음)
  submit.mjs            POST /api/submit   채점 + 저장
  teacher.mjs           POST /api/teacher  교사 코드 확인 후 결과 조회/삭제
  health.mjs            GET  /api/health
  _key.mjs              정답표
  _db.mjs               Neon 연결, 테이블 자동 생성
schema.sql              테이블 정의 (직접 만들 필요 없음)
netlify.toml            Netlify 설정
```

## 1. Neon 데이터베이스 만들기

1. https://neon.com 에 가입하고 **New Project** 를 만듭니다. (지역은 가까운 곳, 예: Asia Pacific - Singapore)
2. 프로젝트 화면의 **Connect** 에서 연결 문자열을 복사합니다.
   `postgresql://사용자:비밀번호@ep-xxxx.../neondb?sslmode=require` 형태입니다.
3. 테이블은 첫 제출 때 자동으로 만들어집니다. 미리 만들고 싶으면 Neon의 **SQL Editor** 에 `schema.sql` 내용을 붙여넣고 실행하세요.

## 2. GitHub에 올리기

이 폴더 전체를 새 저장소로 올립니다. 정답표(`_key.mjs`)가 들어 있으므로 **Private 저장소**를 권장합니다.

```bash
cd gumjeong-quiz
git init
git add .
git commit -m "초졸 검정고시 풀이 앱"
git branch -M main
git remote add origin https://github.com/내아이디/gumjeong-quiz.git
git push -u origin main
```

GitHub 웹에서 올릴 때는 **Add file > Upload files** 로 폴더 내용을 끌어다 놓아도 됩니다.
(이미지가 200장이라 한 번에 올리기 어려우면 위의 `git` 명령을 쓰는 편이 편합니다.)

## 3. Netlify에 배포하기

1. https://app.netlify.com 에서 **Add new site > Import an existing project > GitHub** 를 선택하고 저장소를 고릅니다.
2. 빌드 설정은 `netlify.toml` 이 알려 주므로 그대로 **Deploy** 합니다.
3. **Site configuration > Environment variables** 에 두 개를 추가합니다.

   | 이름 | 값 |
   |---|---|
   | `DATABASE_URL` | Neon에서 복사한 연결 문자열 |
   | `TEACHER_CODE` | 교사가 입력할 코드 (추측하기 어려운 8자 이상 권장) |

4. **Deploys > Trigger deploy > Deploy site** 로 다시 배포하면 환경 변수가 적용됩니다.

배포가 끝나면 `https://사이트이름.netlify.app` 주소를 학생들에게 공유하세요.

> Netlify의 Neon 연동(Netlify DB)을 쓰면 `NETLIFY_DATABASE_URL` 이 자동으로 만들어지는데, 이 앱은 그 이름도 인식합니다.

## 4. 사용 방법

- **학생**: 주소 접속 → 이름(필수), 반/번호(선택) 입력 → 과목 선택 → 풀이 → 제출하면 바로 점수와 정답 확인.
  같은 과목을 여러 번 제출해도 모두 기록되고, 교사 화면의 성적표에는 가장 최근 점수가 나옵니다.
- **교사**: 화면 오른쪽 위 **교사용** 탭 → 교사 코드 입력.
  - 학생별 성적: 과목별 점수와 평균, 40점 미만은 빨간색, 과목 평균 행
  - 문항별 정답률: 과목을 고르면 문항마다 정답률과 가장 많이 고른 오답
  - 제출 기록: 시간순 목록, 잘못 들어온 기록 삭제
  - **CSV로 저장**: 엑셀에서 바로 열리는 성적표

## 5. 내 컴퓨터에서 미리 실행해 보기 (선택)

```bash
npm install
npm install -g netlify-cli
# 프로젝트 폴더에 .env 파일을 만들고 아래 두 줄을 적습니다. (.env는 git에 올라가지 않습니다)
#   DATABASE_URL=postgresql://...
#   TEACHER_CODE=내코드
netlify dev
```

브라우저에서 http://localhost:8888 을 엽니다.

## 참고

- 교사 코드는 서버에서만 확인하며, 틀리면 약 0.8초 늦게 응답합니다. 코드가 길수록 안전합니다.
- 학생이 쓴 이름은 화면에 그대로 출력되지 않고 문자 처리를 거쳐 표시됩니다.
- 학생이 이름을 바꿔 다시 제출하면 다른 학생으로 기록됩니다. 이름 오타는 교사 화면에서 기록을 삭제하고 다시 제출하게 하세요.
- 문항 이미지는 `public/img/과목_번호.webp`, 공통 지문은 `public/img/과목_p첫문항번호.webp` 이고, 어떤 문항이 어떤 지문을 쓰는지는 `public/passages.json` 에 있습니다. (국어 8~9·12~13·16~17번, 음악 3~4·7~8번)
