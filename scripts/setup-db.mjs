// Creates the tables and fictional demo data. Safe to run again: it resets the demo
// accounts' passwords to DEMO_PASSWORD and leaves existing courses and their content alone.
import { readFile } from "node:fs/promises";
import bcrypt from "bcrypt";
import pg from "pg";
import { demoContent, demoProjects } from "./demo-content.mjs";

const { DATABASE_URL, DEMO_PASSWORD } = process.env;
if (!DATABASE_URL) throw new Error("Set DATABASE_URL in .env.local");
if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 8) {
  throw new Error("Set DEMO_PASSWORD (at least 8 characters) in .env.local");
}

const users = [
  ["digit it", "digitit@demo.test", "admin"],
  ["Rupesh", "rupesh@demo.test", "instructor"],
  ["Farah Sheikh", "farah@demo.test", "instructor"],
  ["Meera Pillai", "meera@demo.test", "instructor"],
  ["Mahaswi", "mahaswi@demo.test", "student"],
  ["Sai Kiran Reddy", "saikiran@demo.test", "student"],
  ["Anusha Rao", "anusha@demo.test", "student"],
  ["Harsha Vardhan", "harsha@demo.test", "student"],
  ["Sowmya Naidu", "sowmya@demo.test", "student"],
  ["Pavan Kumar", "pavan@demo.test", "student"],
  ["Harika Chowdary", "harika@demo.test", "student"],
  ["Venkat Rao", "venkat@demo.test", "student"],
];

// Old email to new email for the renamed students. Used once, to update existing accounts.
const RENAMED_EMAILS = [
  ["admin@demo.test", "digitit@demo.test"],
  ["instructor@demo.test", "rupesh@demo.test"],
  ["student@demo.test", "mahaswi@demo.test"],
  ["arjun@demo.test", "saikiran@demo.test"],
  ["divya@demo.test", "anusha@demo.test"],
  ["imran@demo.test", "harsha@demo.test"],
  ["kavya@demo.test", "sowmya@demo.test"],
  ["mohit@demo.test", "pavan@demo.test"],
  ["sara@demo.test", "harika@demo.test"],
  ["vikram@demo.test", "venkat@demo.test"],
];

// Departments (branches) for the demo users. Courses sit under their instructor's department.
const DEPARTMENTS = {
  "rupesh@demo.test": "Computer Science",
  "farah@demo.test": "Information Technology",
  "meera@demo.test": "Electronics and Communication",
  "mahaswi@demo.test": "Computer Science",
  "saikiran@demo.test": "Computer Science",
  "anusha@demo.test": "Information Technology",
  "harsha@demo.test": "Information Technology",
  "sowmya@demo.test": "Electronics and Communication",
  "pavan@demo.test": "Electronics and Communication",
  "harika@demo.test": "Mechanical Engineering",
  "venkat@demo.test": "Mechanical Engineering",
};

const courses = [
  {
    code: "CS101",
    title: "Python Programming",
    description: "Variables, control flow, functions and data structures in Python.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "saikiran", "anusha", "harsha", "sowmya", "pavan"],
  },
  {
    code: "CS201",
    title: "Database Systems",
    description: "Relational design, SQL queries, normalisation and transactions.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "saikiran", "anusha", "harika"],
  },
  {
    code: "CS202",
    title: "Computer Networks",
    description: "The OSI model, TCP/IP, addressing and routing.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "harsha", "sowmya", "harika"],
  },
  {
    code: "CS104",
    title: "Data Structures",
    description: "Arrays, linked lists, stacks, queues and trees, and how to compare them.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "saikiran", "sowmya"],
  },
  {
    code: "CS301",
    title: "Web Development",
    description: "Building web pages with HTML, CSS and JavaScript.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "anusha", "harika", "sowmya"],
  },
  {
    code: "CS302",
    title: "Operating Systems",
    description: "Processes, scheduling, memory management and deadlocks.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "harsha", "saikiran", "anusha"],
  },
  {
    code: "CS303",
    title: "Machine Learning Basics",
    description: "Learning from data: training, testing and measuring a model.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "harika", "harsha"],
  },
  {
    code: "CS102",
    title: "Discrete Mathematics",
    description: "Logic, sets, relations and counting, as used in computer science.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "saikiran", "pavan", "venkat"],
  },
  {
    code: "CS203",
    title: "Software Engineering",
    description: "Requirements, design, testing and teamwork when building software.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "anusha", "harika", "venkat"],
  },
  {
    code: "CS305",
    title: "Cloud Computing",
    description: "Cloud service models, virtual machines and deploying applications.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "harsha", "pavan"],
  },
  {
    code: "CS401",
    title: "Cyber Security",
    description: "Passwords, encryption, network threats and how to defend against them.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "sowmya", "venkat"],
  },
  {
    code: "CS402",
    title: "Artificial Intelligence",
    description: "Search, reasoning and the ideas behind intelligent agents.",
    instructor: "rupesh@demo.test",
    students: ["mahaswi", "saikiran", "harika", "pavan"],
  },
];

/** Adds completed attempts and grades them from the answers, as the app does. */
async function addResults(assessmentId, questionIds, { results = {}, released = false }) {
  for (const [student, picks] of Object.entries(results)) {
    const { rows } = await client.query(
      `INSERT INTO attempts (assessment_id, student_id, started_at, deadline)
       SELECT a.id, u.id, now() - interval '2 days',
              now() - interval '2 days' + make_interval(mins => a.duration_minutes)
         FROM assessments a, users u WHERE a.id = $1 AND u.email = $2 RETURNING id`,
      [assessmentId, `${student}@demo.test`],
    );
    for (const [i, pick] of picks.entries()) {
      if (pick === null) continue; // not answered
      await client.query("INSERT INTO answers VALUES ($1, $2, $3)", [rows[0].id, questionIds[i], pick]);
    }
  }
  await client.query(
    `UPDATE attempts a
        SET submitted_at = started_at + (deadline - started_at) * 0.7,
            total = (SELECT sum(marks) FROM questions WHERE assessment_id = a.assessment_id),
            score = (SELECT COALESCE(sum(q.marks), 0)
                       FROM answers s JOIN questions q ON q.id = s.question_id
                      WHERE s.attempt_id = a.id AND s.selected_option = q.correct_option)
      WHERE assessment_id = $1`,
    [assessmentId],
  );
  await client.query("UPDATE assessments SET results_released = $2 WHERE id = $1", [assessmentId, released]);
}

/** Adds a demo course's materials and assessments. */
async function addContent(courseId, { materials, assessments }) {
  const topicIds = {};
  const topic = async (name) =>
    (topicIds[name] ??= (
      await client.query("INSERT INTO topics (course_id, name) VALUES ($1, $2) RETURNING id", [courseId, name])
    ).rows[0].id);

  for (const [topicName, title, notes, url] of materials) {
    await client.query(
      "INSERT INTO materials (course_id, topic_id, title, notes, url) VALUES ($1, $2, $3, $4, $5)",
      [courseId, await topic(topicName), title, notes, url],
    );
  }
  for (const a of assessments) {
    const { rows } = await client.query(
      `INSERT INTO assessments (course_id, title, instructions, duration_minutes, pass_marks, status, kind)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [
        courseId, a.title, a.instructions, a.duration, a.passMarks,
        a.published ? "published" : "draft",
        /\bquiz\b/i.test(a.title) ? "quiz" : "assessment",
      ],
    );
    const questionIds = [];
    for (const [topicName, difficulty, text, options, correct, explanation] of a.questions) {
      const q = await client.query(
        `INSERT INTO questions (assessment_id, topic_id, difficulty, text, options, correct_option,
                                explanation, is_approved)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE) RETURNING id`,
        [rows[0].id, await topic(topicName), difficulty, text, options, correct, explanation],
      );
      questionIds.push(q.rows[0].id);
    }
    await addResults(rows[0].id, questionIds, a);
  }
}

/** Adds demo projects to courses that have none. */
async function addProjects() {
  for (const p of demoProjects) {
    const { rows } = await client.query(
      `INSERT INTO projects (course_id, title, description, due_at, max_marks)
       SELECT id, $2, $3, date_trunc('hour', now()) + make_interval(days => $4), $5 FROM courses c
        WHERE code = $1 AND NOT EXISTS (SELECT 1 FROM projects WHERE course_id = c.id) RETURNING id`,
      [p.course, p.title, p.description, p.dueInDays, p.maxMarks],
    );
    if (!rows[0]) continue;
    for (const [student, url, notes, marks, feedback] of p.submissions) {
      await client.query(
        `INSERT INTO project_submissions (project_id, student_id, url, notes, submitted_at, marks, feedback)
         SELECT $1, id, $3, $4, now() - interval '4 days', $5, $6 FROM users WHERE email = $2`,
        [rows[0].id, `${student}@demo.test`, url, notes, marks, feedback],
      );
    }
  }
}

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
try {
  await client.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));

  // Students whose email did not match their name. Renaming the email keeps the account and its data.
  for (const [oldEmail, newEmail] of RENAMED_EMAILS) {
    await client.query(
      "UPDATE users SET email = $2 WHERE email = $1 AND NOT EXISTS (SELECT 1 FROM users WHERE email = $2)",
      [oldEmail, newEmail],
    );
  }

  const hash = await bcrypt.hash(DEMO_PASSWORD, 12);
  for (const [i, [name, email, role]] of users.entries()) {
    await client.query(
      `INSERT INTO users (name, email, password_hash, role, id_number, department, semester, about)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash,
         name = EXCLUDED.name,
         id_number = COALESCE(users.id_number, EXCLUDED.id_number),
         department = COALESCE(NULLIF(users.department, ''), EXCLUDED.department),
         semester = COALESCE(NULLIF(users.semester, ''), EXCLUDED.semester),
         about = COALESCE(NULLIF(users.about, ''), EXCLUDED.about)`,
      [
        name, email, hash, role,
        `${role === "student" ? "STU" : "STAFF"}-${String(i + 1).padStart(3, "0")}`,
        DEPARTMENTS[email] ?? (role === "admin" ? "Administration" : "Computer Science"),
        role === "student" ? "4" : "",
        email === "mahaswi@demo.test" ? "Interested in web development and databases." : "",
      ],
    );
  }

  for (const c of courses) {
    await client.query(
      `INSERT INTO courses (code, title, description, instructor_id)
       VALUES ($1, $2, $3, (SELECT id FROM users WHERE email = $4))
       ON CONFLICT (code) DO NOTHING`,
      [c.code, c.title, c.description, c.instructor],
    );
    // Enrolments are added even for existing courses, so re-running this script
    // picks up new students. ON CONFLICT keeps existing enrolments unchanged.
    await client.query(
      `INSERT INTO enrollments (course_id, student_id)
       SELECT c.id, u.id FROM courses c, users u
        WHERE c.code = $1 AND u.email = ANY($2)
       ON CONFLICT DO NOTHING`,
      [c.code, c.students.map((s) => `${s}@demo.test`)],
    );
  }
  // Only courses that have no topics yet, so an instructor's own work is never touched.
  const { rows: emptyCourses } = await client.query(
    `SELECT id, code FROM courses c WHERE code = ANY($1)
        AND NOT EXISTS (SELECT 1 FROM topics WHERE course_id = c.id)
      ORDER BY id`,
    [Object.keys(demoContent)],
  );
  for (const { id, code } of emptyCourses) await addContent(id, demoContent[code]);
  await addProjects();

  console.log(`Ready: ${users.length} demo users and ${courses.length} demo courses.`);
} finally {
  await client.end();
}
