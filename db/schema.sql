-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'instructor', 'student')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Only a hash of the session token is stored, so a leaked table cannot be used to sign in.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS courses (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code          TEXT NOT NULL UNIQUE CHECK (code = upper(code)),
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  instructor_id INTEGER REFERENCES users(id),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS courses_instructor_id_idx ON courses(instructor_id);

-- The primary key makes it impossible to enrol a student in a course twice.
CREATE TABLE IF NOT EXISTS enrollments (
  course_id   INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, student_id)
);

CREATE INDEX IF NOT EXISTS enrollments_student_id_idx ON enrollments(student_id);

-- Topics link questions to materials, which is what makes topic-wise
-- performance and "study this next" recommendations possible.
CREATE TABLE IF NOT EXISTS topics (
  id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name      TEXT NOT NULL
);

-- "SQL joins" and "sql Joins" count as the same topic within a course.
CREATE UNIQUE INDEX IF NOT EXISTS topics_course_name_idx ON topics(course_id, lower(name));

-- A material has notes, a link, a file, or any mix of them. Files live in the
-- database because free hosting platforms do not keep files written to disk.
CREATE TABLE IF NOT EXISTS materials (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id  INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  topic_id   INTEGER NOT NULL REFERENCES topics(id),
  title      TEXT NOT NULL,
  notes      TEXT NOT NULL DEFAULT '',
  url        TEXT NOT NULL DEFAULT '',
  file_name  TEXT,
  file_data  BYTEA,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (notes <> '' OR url <> '' OR file_data IS NOT NULL),
  CHECK ((file_name IS NULL) = (file_data IS NULL))
);

CREATE INDEX IF NOT EXISTS materials_course_id_idx ON materials(course_id);
CREATE INDEX IF NOT EXISTS materials_topic_id_idx ON materials(topic_id);

CREATE TABLE IF NOT EXISTS assessments (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id        INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  instructions     TEXT NOT NULL DEFAULT '',
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 1 AND 300),
  pass_marks       INTEGER NOT NULL CHECK (pass_marks > 0),
  status           TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Quizzes are short check-ins; assessments are the formal tests. Added after the
-- first release, so existing databases get the column here too.
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'assessment'
  CHECK (kind IN ('assessment', 'quiz'));

CREATE INDEX IF NOT EXISTS assessments_course_id_idx ON assessments(course_id);

CREATE TABLE IF NOT EXISTS questions (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  assessment_id  INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  topic_id       INTEGER NOT NULL REFERENCES topics(id),
  text           TEXT NOT NULL,
  options        TEXT[] NOT NULL CHECK (cardinality(options) = 4),
  correct_option INTEGER NOT NULL CHECK (correct_option BETWEEN 0 AND 3),
  explanation    TEXT NOT NULL DEFAULT '',
  difficulty     TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  marks          INTEGER NOT NULL DEFAULT 1 CHECK (marks BETWEEN 1 AND 20),
  source         TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ai')),
  is_approved    BOOLEAN NOT NULL,
  CHECK (source = 'ai' OR is_approved)
);

CREATE INDEX IF NOT EXISTS questions_assessment_id_idx ON questions(assessment_id);
CREATE INDEX IF NOT EXISTS questions_topic_id_idx ON questions(topic_id);

-- Releasing results shows scores and answers, and closes the assessment to new attempts.
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS results_released BOOLEAN NOT NULL DEFAULT FALSE;

-- One row per student per assessment: the UNIQUE rule is what prevents a second
-- attempt or a duplicate submission. The deadline is fixed when the attempt starts,
-- so refreshing the page or changing the computer's clock cannot extend it.
CREATE TABLE IF NOT EXISTS attempts (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  student_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deadline      TIMESTAMPTZ NOT NULL,
  submitted_at  TIMESTAMPTZ,
  score         INTEGER,
  total         INTEGER,
  UNIQUE (assessment_id, student_id),
  CHECK ((submitted_at IS NULL) = (score IS NULL) AND (score IS NULL) = (total IS NULL))
);

CREATE INDEX IF NOT EXISTS attempts_student_id_idx ON attempts(student_id);

-- Saved as the student picks each option. No row means the question was not answered.
CREATE TABLE IF NOT EXISTS answers (
  attempt_id      INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id     INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option INTEGER NOT NULL CHECK (selected_option BETWEEN 0 AND 3),
  PRIMARY KEY (attempt_id, question_id)
);

-- Profile details. The admin sets the first three; users edit phone and about themselves.
ALTER TABLE users ADD COLUMN IF NOT EXISTS id_number TEXT UNIQUE; -- roll number or staff ID
ALTER TABLE users ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS semester TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS about TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS projects (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id   INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  due_at      TIMESTAMPTZ NOT NULL,
  max_marks   INTEGER NOT NULL CHECK (max_marks BETWEEN 1 AND 100),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS projects_course_id_idx ON projects(course_id);

-- One submission per student per project. Sending again replaces it, until it is marked.
CREATE TABLE IF NOT EXISTS project_submissions (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id   INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  student_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url          TEXT NOT NULL DEFAULT '',
  notes        TEXT NOT NULL DEFAULT '',
  file_name    TEXT,
  file_data    BYTEA,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  marks        INTEGER CHECK (marks >= 0),
  feedback     TEXT NOT NULL DEFAULT '',
  UNIQUE (project_id, student_id),
  CHECK (url <> '' OR file_data IS NOT NULL),
  CHECK ((file_name IS NULL) = (file_data IS NULL))
);

CREATE INDEX IF NOT EXISTS project_submissions_student_id_idx ON project_submissions(student_id);
