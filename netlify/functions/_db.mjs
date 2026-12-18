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
      created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
    await q`CREATE INDEX IF NOT EXISTS submissions_created_idx ON submissions (created_at DESC)`;
  })().catch((e) => { schemaReady = undefined; throw e; });
  return schemaReady;
}

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
