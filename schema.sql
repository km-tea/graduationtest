-- Neon SQL Editor에 직접 실행해도 되고, 실행하지 않아도 첫 제출 때 자동으로 만들어집니다.
CREATE TABLE IF NOT EXISTS submissions (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  class_name  TEXT        NOT NULL DEFAULT '',
  subject     TEXT        NOT NULL,
  answers     TEXT        NOT NULL,   -- 20자리 숫자. 0은 미응답
  score       INTEGER     NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at  TIMESTAMPTZ,                -- 시험 시작 시각
  late        BOOLEAN     NOT NULL DEFAULT false  -- 제한시간을 넘겨 제출됨
);
CREATE TABLE IF NOT EXISTS exams (          -- 학생·과목별 시험 시작 기록
  name        TEXT        NOT NULL,
  class_name  TEXT        NOT NULL DEFAULT '',
  subject     TEXT        NOT NULL,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (name, class_name, subject)
);
CREATE UNIQUE INDEX IF NOT EXISTS submissions_once ON submissions (name, class_name, subject);
CREATE INDEX IF NOT EXISTS submissions_created_idx ON submissions (created_at DESC);
