// 과목당 제한시간(초). 기본 40분. 바꾸려면 Netlify 환경 변수 LIMIT_MINUTES (예: 30)를 추가하고 다시 배포하세요.
const minutes = Number(process.env.LIMIT_MINUTES);
export const LIMIT_SEC = Math.round((minutes > 0 ? minutes : 40) * 60);
// 네트워크 지연을 감안한 여유 시간(초). 이 시간을 넘겨 제출되면 '시간 초과'로 표시됩니다.
export const GRACE_SEC = 60;
