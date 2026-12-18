import { getSql, ensureSchema, json } from './_db.mjs';
import { SUBJECTS } from './_key.mjs';
import { LIMIT_SEC } from './_config.mjs';

// 시험 시작: 서버가 시작 시각을 기록합니다. 이미 시작했다면 처음 기록한 시각을 그대로 돌려줍니다.
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST 요청만 받을 수 있어요.' }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: '잘못된 요청이에요.' }, 400); }

  const name = String(b.name ?? '').trim().slice(0, 30);
  const group = String(b.group ?? '').trim().slice(0, 30);
  const subject = String(b.subject ?? '');
  if (!name) return json({ error: '이름을 입력해 주세요.' }, 400);
  if (!SUBJECTS.includes(subject)) return json({ error: '알 수 없는 과목이에요.' }, 400);

  try {
    await ensureSchema();
    const sql = getSql();
    const done = await sql`SELECT 1 AS x FROM submissions WHERE name=${name} AND class_name=${group} AND subject=${subject} LIMIT 1`;
    if (done.length) return json({ error: '이미 제출한 과목이에요. 다시 풀어야 하면 선생님께 말씀해 주세요.' }, 409);
    await sql`INSERT INTO exams (name, class_name, subject) VALUES (${name}, ${group}, ${subject}) ON CONFLICT DO NOTHING`;
    const r = await sql`SELECT (EXTRACT(EPOCH FROM started_at) * 1000)::float8 AS s, (EXTRACT(EPOCH FROM now()) * 1000)::float8 AS n
                        FROM exams WHERE name=${name} AND class_name=${group} AND subject=${subject}`;
    return json({ started_at: Number(r[0].s), now: Number(r[0].n), limit: LIMIT_SEC });
  } catch (e) {
    console.error(e);
    return json({ error: '시험을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.' }, 500);
  }
};
export const config = { path: '/api/start' };
