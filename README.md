# 초졸 검정고시 풀이 (Netlify + Neon + GitHub)

학생이 이름을 입력하고 문제를 풀어 제출하면 **서버에서 채점**하고 결과를 **Neon(Postgres)** 에 저장합니다.
교사는 **교사용 탭**에서 교사 코드를 입력해 학생별 성적, 문항별 정답률, 제출 기록을 봅니다.

```
public/                 화면(index.html), 문항 이미지(img/), 공통 지문 목록(passages.json)
netlify/functions/      서버 코드 (정답표는 여기에만 있어 학생 화면에 노출되지 않음)
  start.mjs             POST /api/start    시험 시작(서버가 시작 시각을 기록)
  submit.mjs            POST /api/submit   채점 + 저장 (과목당 1회)
  _config.mjs           제한시간 설정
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
   | `LIMIT_MINUTES` | (선택) 과목당 제한시간(분). 비워 두면 40분 |

4. **Deploys > Trigger deploy > Deploy site** 로 다시 배포하면 환경 변수가 적용됩니다.

배포가 끝나면 `https://사이트이름.netlify.app` 주소를 학생들에게 공유하세요.

> Netlify의 Neon 연동(Netlify DB)을 쓰면 `NETLIFY_DATABASE_URL` 이 자동으로 만들어지는데, 이 앱은 그 이름도 인식합니다.

## 4. 사용 방법

- **학생**: 주소 접속 → 이름(필수), 반/번호(선택) 입력 → 과목 선택 → **시험 시작** → 풀이 → 제출하면 바로 점수와 정답 확인.
  - 과목마다 제한시간이 40분이고, 시작 버튼을 누르는 순간부터 흐릅니다. 시간은 서버가 기록하므로 새로고침하거나 다른 기기에서 열어도 이어집니다.
  - 시간이 끝나기 전에 직접 제출해도 되고, 끝나면 자동으로 제출됩니다.
  - 한 번에 한 과목만 진행할 수 있습니다. 진행 중인 과목을 제출해야 다음 과목을 시작할 수 있습니다.
  - **제출한 뒤에는 수정할 수 없고, 같은 과목을 다시 제출할 수도 없습니다.**
- **교사**: 화면 오른쪽 위 **교사용** 탭 → 교사 코드 입력.
  - 학생별 성적: 과목별 점수와 평균, 40점 미만은 빨간색, 과목 평균 행
  - 문항별 정답률: 과목을 고르면 문항마다 정답률과 가장 많이 고른 오답
  - 제출 기록: 시간순 목록, 걸린 시간, 시간 초과 표시, 기록 삭제
  - **CSV로 저장**: 엑셀에서 바로 열리는 성적표

### 다시 풀게 해 주고 싶을 때
교사용 탭의 **제출 기록**에서 그 기록을 삭제하면 서버에서 해당 과목의 시작·제출 기록이 지워집니다.
그 뒤 학생이 **성적표 > 이 기기의 기록 지우기**를 누르면 그 과목을 처음부터 다시 풀 수 있습니다.

### 시간 초과 표시
자동 제출은 시간이 끝나는 즉시 이뤄집니다. 네트워크 지연을 감안해 60초의 여유를 두고, 그보다 늦게 도착한 제출은 점수는 그대로 기록하되 교사 화면에 **시간 초과**(성적표에는 `*`)로 표시합니다.
(탭을 닫거나 기기가 꺼져 시간이 끝난 뒤에 다시 접속한 경우에도 이렇게 표시됩니다.)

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
- 학생을 이름과 반/번호로 구분합니다. 이름을 다르게 적어 다시 제출하면 다른 학생으로 기록되니, 교사 화면에서 같은 학생이 두 번 보이는지 확인해 주세요.
- 문항 이미지는 `public/img/과목_번호.webp`, 공통 지문은 `public/img/과목_p첫문항번호.webp` 이고, 어떤 문항이 어떤 지문을 쓰는지는 `public/passages.json` 에 있습니다. (국어 8~9·12~13·16~17번, 음악 3~4·7~8번)
