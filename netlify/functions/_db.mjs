import { neon } from '@neondatabase/serverless';

let sql;
let schemaReady;

export function getSql() {
  if (globalThis.__TEST_SQL) return globalThis.__TEST_SQL; // 테스트 전용
  if (!sql) {
    const url = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL 환경 변수가 설정되지 않았습니다.');
    sql = neon(url);
  }
  return sql;
}

// 처음 호출될 때 테이블을 자동으로 만듭니다. (schema.sql과 같은 내용)
export function ensureSchema() {
  schemaReady ??= (async () => {
    const q = getSql();
    await q`CREATE TABLE IF NOT EXISTS submissions (
      id          BIGSERIAL PRIMARY KEY,
      name        TEXT        NOT NULL,
      class_name  TEXT        NOT NULL DEFAULT '',
      subject     TEXT        NOT NULL,
      answers     TEXT        NOT NULL,
      score       INTEGER     NOT NULL,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      started_at  TIMESTAMPTZ,
      late        BOOLEAN     NOT NULL DEFAULT false
    )`;
    await q`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ`;
    await q`ALTER TABLE submissions ADD COLUMN IF NOT EXISTS late BOOLEAN NOT NULL DEFAULT false`;
    await q`CREATE INDEX IF NOT EXISTS submissions_created_idx ON submissions (created_at DESC)`;
    await q`CREATE TABLE IF NOT EXISTS exams (
      name        TEXT        NOT NULL,
      class_name  TEXT        NOT NULL DEFAULT '',
      subject     TEXT        NOT NULL,
      started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (name, class_name, subject)
    )`;
    // 같은 학생·과목의 중복 제출을 막는 보조 장치. 예전 데이터에 중복이 있으면 건너뜁니다.
    try { await q`CREATE UNIQUE INDEX IF NOT EXISTS submissions_once ON submissions (name, class_name, subject)`; } catch {}
  })().catch((e) => { schemaReady = undefined; throw e; });
  return schemaReady;
}

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
