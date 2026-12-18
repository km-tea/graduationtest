import { createHash, timingSafeEqual } from 'node:crypto';
import { getSql, ensureSchema, json } from './_db.mjs';
import { KEY, SUBJECTS } from './_key.mjs';

const digest = (s) => createHash('sha256').update(String(s)).digest();

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST 요청만 받을 수 있어요.' }, 405);

  const expected = process.env.TEACHER_CODE;
  if (!expected) return json({ error: '서버에 TEACHER_CODE가 설정되지 않았어요.' }, 500);

  let b;
  try { b = await req.json(); } catch { return json({ error: '잘못된 요청이에요.' }, 400); }

  if (!timingSafeEqual(digest(b.code ?? ''), digest(expected))) {
    await new Promise((r) => setTimeout(r, globalThis.__TEST_SQL ? 0 : 800)); // 무작위 대입 지연
    return json({ error: '교사 코드가 올바르지 않아요.' }, 401);
  }

  try {
    await ensureSchema();
    const sql = getSql();
    if (b.action === 'delete') {
      const id = Number(b.id);
      if (!Number.isInteger(id)) return json({ error: '잘못된 요청이에요.' }, 400);
      await sql`DELETE FROM submissions WHERE id = ${id}`;
      return json({ ok: true });
    }
    const rows = await sql`SELECT id, name, class_name, subject, answers, score, created_at
                           FROM submissions ORDER BY created_at DESC, id DESC LIMIT 5000`;
    return json({ rows, key: KEY, subjects: SUBJECTS });
  } catch (e) {
    console.error(e);
    return json({ error: '데이터를 불러오지 못했어요.' }, 500);
  }
};

export const config = { path: '/api/teacher' };
