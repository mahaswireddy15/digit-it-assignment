# Student Learning and Performance Analytics Platform

A full-stack web application for instructors to manage courses, generate AI-assisted MCQ questions, run timed assessments and quizzes, and track student performance with topic-wise analysis and personalised recommendations.

**Candidate:** [pannala mahaswi reddy] · **Roll number:** [2311IT010136]

Built with Next.js 16 (React, Node.js) and PostgreSQL. AI question generation uses Groq (open gpt-oss models) and Google Gemini, with keys kept on the server.

## Run locally

Requires Node.js 22 or newer.

1. `npm install`
2. Copy `.env.example` to `.env.local` and set `DEMO_PASSWORD` (at least 8 characters). For AI questions, add a free Groq key (https://console.groq.com/keys) as `GROQ_API_KEY`, a free Gemini key (https://aistudio.google.com) as `AI_API_KEY`, or both.
3. `npm run db:local` starts an embedded PostgreSQL on port 5433. Leave it running.
4. In a second terminal, `npm run db:setup` creates the tables and the demo data.
5. `npm run dev`, then open http://localhost:3000

To use a hosted PostgreSQL instead, set its URL as `DATABASE_URL` and skip step 3.

## Mobile app

A student mobile app lives in `mobile/` (Expo, React Native). It uses the same database through the server's mobile API. See [mobile/README.md](mobile/README.md) for setup. The website is also installable on a phone home screen, and it is responsive.

## Demo accounts

All demo accounts use the `DEMO_PASSWORD` you chose.

| Role | Email | Notes |
|---|---|---|
| Admin | digitit@demo.test | Manages users, courses and departments |
| Instructor | rupesh@demo.test | Teaches all 12 demo courses |
| Student | mahaswi@demo.test | Enrolled in 12 courses, with completed results |

The demo data also includes 2 more instructor accounts (Farah Sheikh, Meera Pillai) that teach no courses, 8 students across 4 departments, 12 courses, 17 quizzes and assessments (including drafts), completed attempts with results, and projects with submissions.

## Requirements checklist

| Requirement | Status | Where to find it |
|---|---|---|
| User authentication and role-based access | Done | Sign-in per role (`/login/admin`, `/login/instructor`, `/login/student`). Every page checks the role. |
| Course and learning material management | Done | Admin manages courses and users. Instructors add materials as notes, links or files (PDF, DOCX, PPTX, TXT, up to 4 MB). |
| AI-generated questions by topic, difficulty or material | Done | Instructor → assessment → Generate questions. Up to 100 questions, made in batches of 10. |
| Instructor review, editing and approval of AI questions | Done | Each AI question can be edited and approved. Unapproved questions are marked. |
| Online MCQ assessments with duration and passing marks | Done | Assessments and quizzes, with configurable duration and passing marks. |
| Automatic grading and result generation | Done | Graded on submission or when time runs out. Results are released by the instructor. |
| Student and instructor dashboards | Done | Student: courses, quizzes and assessments, projects, performance. Instructor: courses, assessments, reports. Admin: platform activity, departments, courses. |
| Topic-wise performance and recommendations | Done | Topic scores on the performance page. Topics below 50% get study recommendations. |
| Search, filtering and reporting | Done | Search on assessments and courses. Filters on admin lists and instructor reports. CSV export for instructors. |
| Students access only enrolled courses | Done | Courses and assessments outside a student's enrolments return "not found". |
| Timers continue after page refresh | Done | The deadline is stored on the server, so a refresh or a return later resumes the same countdown. |
| Duplicate submissions prevented | Done | One attempt per student per assessment, enforced by the database. A second submit changes nothing. |
| Correct answers hidden until results are released | Done | Correct answers and explanations are not sent to the student's browser until release. |
| AI questions approved before publishing | Done | An assessment with unapproved questions cannot be published. |
| Statistics from database records | Done | Every figure is a live query. No figures are stored by hand. |
| Responsive design | Checked at phone width (390 px) | Navigation wraps on small screens. Tables scroll inside their box. |
| Mobile app (student) | Built, tested in a phone-sized browser | `mobile/`. Not yet run on a real phone or emulator. |
| Deployment | Deployed on Vercel | https://digit-it-assignment.vercel.app. See the deployment section below. |

## Assumptions

- Admins create all accounts. There is no public sign-up.
- Users are deactivated and courses archived, never deleted, so results are kept.
- A user's role is fixed once the account is created.
- Each course has at most one instructor.
- Archived courses are hidden from instructors and students.
- Every material and question belongs to one topic of its course.
- Questions have four options and exactly one correct answer.
- Quizzes are short check-ins, and assessments are formal tests. Students see them in separate sections. Both use the same rules.
- A published assessment is locked. It must return to draft before it can be edited.
- A student can take each assessment once. Marks are for correct answers only, with no negative marking.
- If time runs out, the answers saved so far are submitted and graded.
- Releasing results shows scores and correct answers, and closes the assessment to new attempts. It is only possible when nobody is mid-attempt, and it cannot be undone.
- An assessment cannot return to draft once a student has started it.
- Topic recommendations and student statistics use released results only. Showing unreleased scores would reveal results before the instructor releases them. A topic below 50% across those results gets recommendations.
- Instructor figures include every graded attempt, even before results are released to students.
- Dates are shown in Indian time.
- Projects are an extra feature. Students submit a link, a file or both, and can replace it until the due date or until it is marked. Project marks are separate from assessment scores and topic statistics.
- Admins set names, roll numbers or staff IDs, departments and semesters. Users can change only their phone number, description and password.
- Uploaded files (up to 4 MB) are stored in the database, because free hosting platforms do not keep files written to disk.

## AI usage

**During development:** AI tools (Claude, via Claude Code) were used to draft and review code, write tests, and check the requirements. Every change was run and checked by the candidate.

**In the application:** Question generation sends the course name, the topic, the chosen material and existing questions to Groq (open gpt-oss models), with Google Gemini as a fallback. No student information is sent. The server checks each reply and keeps only well-formed questions. Every AI question is saved unapproved and must be approved by an instructor before it can be published. On Gemini's free tier, Google may use the content to improve its products, so confidential material should not be uploaded.

## Known limitations

- **AI quotas:** Groq and Gemini free tiers have limits. When they run out, generation shows a message and can be retried later.
- **AI accuracy:** Generated questions can be wrong. The instructor review is required and must be done carefully.
- **Scanned PDFs:** Only text can be read from most PDFs. A scanned PDF needs a Gemini key.
- **Recommendations** depend on released results. Before release, a student sees no topic recommendations.
- **Testing:** Core flows were tested by hand in a browser (sign-in, dashboards, quiz taking, submission, release, generation, admin and instructor pages). There is no automated test suite yet.
- **Responsive design** was checked at phone width only. Other sizes were not checked in detail.
- **Single instructor per course**, and no course hand-over or co-teaching.
- **No email notifications.**
- **Files** are limited to 4 MB and kept in the database.

## Deployment

The web app is deployed on Vercel at https://digit-it-assignment.vercel.app. It runs as a Next.js app on a Node.js host, with a hosted PostgreSQL database. The server environment variables `DATABASE_URL`, `DEMO_PASSWORD`, `GROQ_API_KEY` and `AI_API_KEY` are set in the Vercel project settings. Run `npm run db:setup` once against the hosted database to create the tables and demo data. Keys belong only on the server.

To deploy a copy elsewhere, host the Next.js app on a Node.js platform, use a hosted PostgreSQL database, and set the same variables there.

## Project layout

- `app/`: pages and server actions for each role (`admin/`, `instructor/`, `student/`), plus sign-in.
- `lib/`: database access, authentication, AI generation, grading, reports.
- `components/`: shared layout and interface pieces.
- `db/schema.sql`: all tables. Safe to run more than once.
- `scripts/`: local database, setup and demo data.
