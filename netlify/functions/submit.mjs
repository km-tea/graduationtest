import { getSql, ensureSchema, json } from './_db.mjs';
import { KEY, SUBJECTS } from './_key.mjs';
import { LIMIT_SEC, GRACE_SEC } from './_config.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST 요청만 받을 수 있어요.' }, 405);

  let b;
  try { b = await req.json(); } catch { return json({ error: '잘못된 요청이에요.' }, 400); }

  const name = String(b.name ?? '').trim().slice(0, 30);
  const group = String(b.group ?? '').trim().slice(0, 30);
  const subject = String(b.subject ?? '');
  const a = b.answers;

  if (!name) return json({ error: '이름을 입력해 주세요.' }, 400);
  if (!SUBJECTS.includes(subject)) return json({ error: '알 수 없는 과목이에요.' }, 400);
  if (!Array.isArray(a) || a.length !== 20 || !a.every((v) => Number.isInteger(v) && v >= 0 && v <= 4)) {
    return json({ error: '답안 형식이 올바르지 않아요.' }, 400);
  }

  const key = KEY[subject];
  const correct = a.filter((v, i) => v === key[i]).length;
  const score = correct * 5;
  const answers = a.join('');
  const limit = LIMIT_SEC + GRACE_SEC;

  try {
    await ensureSchema();
    const sql = getSql();
    // 시작 기록이 없으면(예: 시작 요청이 실패한 경우) 지금을 시작 시각으로 봅니다.
    await sql`INSERT INTO exams (name, class_name, subject) VALUES (${name}, ${group}, ${subject}) ON CONFLICT DO NOTHING`;
    // 한 학생이 한 과목을 한 번만 제출할 수 있습니다. 제한시간(+여유)을 넘기면 late 로 표시합니다.
    const ins = await sql`INSERT INTO submissions (name, class_name, subject, answers, score, started_at, late)
      SELECT e.name, e.class_name, e.subject, ${answers}, ${score}, e.started_at,
             (now() > e.started_at + ${limit}::int * interval '1 second')
      FROM exams e
      WHERE e.name = ${name} AND e.class_name = ${group} AND e.subject = ${subject}
        AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.name = ${name} AND s.class_name = ${group} AND s.subject = ${subject})
      RETURNING id, late`;
    if (!ins.length) return json({ error: '이미 제출한 과목이에요. 제출한 뒤에는 다시 제출할 수 없어요.' }, 409);
    return json({ score, correct, key, late: !!ins[0].late });
  } catch (e) {
    console.error(e);
    if (String(e && e.message).includes('submissions_once')) return json({ error: '이미 제출한 과목이에요.' }, 409);
    return json({ error: '결과를 저장하지 못했어요. 잠시 후 다시 제출해 주세요.' }, 500);
  }
};

export const config = { path: '/api/submit' };
