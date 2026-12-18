-- Neon SQL Editor에 직접 실행해도 되고, 실행하지 않아도 첫 제출 때 자동으로 만들어집니다.
CREATE TABLE IF NOT EXISTS submissions (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  class_name  TEXT        NOT NULL DEFAULT '',
  subject     TEXT        NOT NULL,
  answers     TEXT        NOT NULL,   -- 20자리 숫자. 0은 미응답
  score       INTEGER     NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS submissions_created_idx ON submissions (created_at DESC);
