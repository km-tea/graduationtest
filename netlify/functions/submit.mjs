import { getSql, ensureSchema, json } from './_db.mjs';
import { KEY, SUBJECTS } from './_key.mjs';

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

  try {
    await ensureSchema();
    const sql = getSql();
    await sql`INSERT INTO submissions (name, class_name, subject, answers, score)
              VALUES (${name}, ${group}, ${subject}, ${a.join('')}, ${score})`;
  } catch (e) {
    console.error(e);
    return json({ error: '결과를 저장하지 못했어요. 잠시 후 다시 제출해 주세요.' }, 500);
  }
  return json({ score, correct, key });
};

export const config = { path: '/api/submit' };
