"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AiError, generateQuestions, type GenerateRequest } from "@/lib/ai";
import { BATCH_SIZE } from "@/lib/generation";
import { finishExpired } from "@/lib/attempts";
import { db, transaction } from "@/lib/db";
import { extractText } from "@/lib/extract";
import { FILE_TYPES, fileExtension, readUpload } from "@/lib/files";
import { isWebLink, text, type FormState } from "@/lib/forms";
import {
  changeDraft,
  getOwnAssessment,
  getOwnCourse,
  lockAssessment,
  publishProblems,
  topicId,
} from "@/lib/instructor";
import { noticeHref } from "@/lib/notices";
import { parseId } from "@/lib/params";

const refresh = () => revalidatePath("/instructor", "layout");
const LOCKED = "This assessment is published. Return it to draft before changing it.";

/* Materials */

/** Finds the course a material belongs to, and checks that this instructor owns it. */
async function ownMaterialCourse(materialId: number) {
  await requireRole("instructor");
  const { rows } = await db.query("SELECT course_id FROM materials WHERE id = $1", [materialId]);
  if (!rows[0]) notFound();
  return getOwnCourse(rows[0].course_id);
}

/** Creates a material when id is null, otherwise updates that material. */
export async function saveMaterial(
  courseId: number,
  id: number | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const course = id === null ? await getOwnCourse(courseId) : await ownMaterialCourse(id);
  const values = {
    title: text(form, "title"),
    topic: text(form, "topic"),
    notes: text(form, "notes"),
    url: text(form, "url"),
  };
  const fail = (error: string): FormState => ({ error, values });

  if (!values.title || values.title.length > 150) return fail("Enter a title of up to 150 characters.");
  if (!values.topic || values.topic.length > 80) return fail("Enter a topic of up to 80 characters.");
  if (values.notes.length > 50_000) return fail("Keep the notes under 50,000 characters.");
  if (values.url && !isWebLink(values.url)) return fail("Enter a full web link starting with https://");

  const { file, error } = readUpload(form, FILE_TYPES);
  if (error) return fail(error);
  const removeFile = form.get("removeFile") === "on";

  const hasStoredFile =
    id !== null &&
    !removeFile &&
    (await db.query("SELECT 1 FROM materials WHERE id = $1 AND file_name IS NOT NULL", [id])).rows
      .length > 0;
  if (!values.notes && !values.url && !file && !hasStoredFile) {
    return fail("Add notes, a link or a file.");
  }

  const topic = await topicId(db, course.id, values.topic);
  const data = file ? Buffer.from(await file.arrayBuffer()) : null;
  if (id === null) {
    await db.query(
      `INSERT INTO materials (course_id, topic_id, title, notes, url, file_name, file_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [course.id, topic, values.title, values.notes, values.url, file?.name ?? null, data],
    );
  } else {
    // $8 decides whether the stored file is replaced (or removed) or left alone.
    await db.query(
      `UPDATE materials SET topic_id = $2, title = $3, notes = $4, url = $5,
              file_name = CASE WHEN $8 THEN $6 ELSE file_name END,
              file_data = CASE WHEN $8 THEN $7 ELSE file_data END
        WHERE id = $1`,
      [id, topic, values.title, values.notes, values.url, file?.name ?? null, data, !!file || removeFile],
    );
  }
  refresh();
  redirect(noticeHref(`/instructor/courses/${course.id}`, "material-saved"));
}

export async function deleteMaterial(id: number) {
  const course = await ownMaterialCourse(id);
  await db.query("DELETE FROM materials WHERE id = $1", [id]);
  refresh();
  redirect(noticeHref(`/instructor/courses/${course.id}`, "material-deleted"));
}

/* Assessments */

/** Creates a draft assessment when id is null, otherwise updates that draft. */
export async function saveAssessment(
  courseId: number,
  id: number | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  if (id === null) await getOwnCourse(courseId);
  const values = {
    title: text(form, "title"),
    instructions: text(form, "instructions"),
    duration: text(form, "duration"),
    passMarks: text(form, "passMarks"),
    kind: text(form, "kind"),
  };
  const fail = (error: string): FormState => ({ error, values });
  const duration = parseId(values.duration);
  const passMarks = parseId(values.passMarks);

  if (!values.title || values.title.length > 150) return fail("Enter a title of up to 150 characters.");
  if (!["assessment", "quiz"].includes(values.kind)) return fail("Choose whether this is a quiz or an assessment.");
  if (values.instructions.length > 2000) return fail("Keep the instructions under 2,000 characters.");
  if (!duration || duration > 300) return fail("Set a duration between 1 and 300 minutes.");
  if (!passMarks || passMarks > 1000) return fail("Set passing marks of at least 1.");

  if (id !== null) {
    const changed = await changeDraft(id, (client) =>
      client.query(
        `UPDATE assessments SET title = $2, instructions = $3, duration_minutes = $4, pass_marks = $5, kind = $6
          WHERE id = $1`,
        [id, values.title, values.instructions, duration, passMarks, values.kind],
      ),
    );
    refresh();
    return changed ? { saved: true } : fail(LOCKED);
  }

  const { rows } = await db.query(
    `INSERT INTO assessments (course_id, title, instructions, duration_minutes, pass_marks, kind)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [courseId, values.title, values.instructions, duration, passMarks, values.kind],
  );
  refresh();
  redirect(noticeHref(`/instructor/assessments/${rows[0].id}`, "assessment-saved"));
}

export async function publishAssessment(id: number) {
  let blocked = false;
  await changeDraft(id, async (client) => {
    // Checked again here, under the lock. If it fails, the page lists the problems.
    if ((await publishProblems(client, id)).length > 0) {
      blocked = true;
      return;
    }
    await client.query("UPDATE assessments SET status = 'published' WHERE id = $1", [id]);
  });
  refresh();
  redirect(noticeHref(`/instructor/assessments/${id}`, blocked ? "publish-blocked" : "assessment-published"));
}

export async function returnToDraft(id: number) {
  await getOwnAssessment(id);
  let returned = false;
  await transaction(async (client) => {
    await lockAssessment(client, id);
    // A separate query after the lock, so an attempt started a moment ago is seen.
    // Editing questions that a student has already answered would corrupt their result.
    const { rowCount } = await client.query(
      `UPDATE assessments SET status = 'draft'
        WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM attempts WHERE assessment_id = $1)`,
      [id],
    );
    returned = rowCount === 1;
  });
  refresh();
  redirect(noticeHref(`/instructor/assessments/${id}`, returned ? "assessment-returned" : "return-blocked"));
}

/**
 * Shows scores and answers to students and closes the assessment to new attempts.
 * Waits until nobody is mid-attempt, so answers cannot reach someone still taking it.
 */
export async function releaseResults(id: number) {
  await getOwnAssessment(id);
  await finishExpired({ assessmentId: id });
  let released = false;
  await transaction(async (client) => {
    await lockAssessment(client, id);
    const { rowCount } = await client.query(
      `UPDATE assessments SET results_released = TRUE
        WHERE id = $1 AND status = 'published'
          AND EXISTS (SELECT 1 FROM attempts WHERE assessment_id = $1)
          AND NOT EXISTS (SELECT 1 FROM attempts WHERE assessment_id = $1 AND submitted_at IS NULL)`,
      [id],
    );
    released = rowCount === 1;
  });
  refresh();
  redirect(noticeHref(`/instructor/assessments/${id}`, released ? "results-released" : "results-blocked"));
}

export async function deleteAssessment(id: number) {
  const assessment = await getOwnAssessment(id);
  await changeDraft(id, (client) => client.query("DELETE FROM assessments WHERE id = $1", [id]));
  refresh();
  redirect(noticeHref(`/instructor/courses/${assessment.course_id}`, "assessment-deleted"));
}

/* Questions */

/** Adds a question when id is null, otherwise updates that question. */
export async function saveQuestion(
  assessmentId: number,
  id: number | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const assessment = await getOwnAssessment(assessmentId);
  const options = [0, 1, 2, 3].map((i) => text(form, `option${i}`));
  const values: Record<string, string> = {
    text: text(form, "text"),
    topic: text(form, "topic"),
    difficulty: text(form, "difficulty"),
    marks: text(form, "marks"),
    explanation: text(form, "explanation"),
    correct: text(form, "correct"),
  };
  options.forEach((option, i) => (values[`option${i}`] = option));
  const fail = (error: string): FormState => ({ error, values });
  const marks = parseId(values.marks);

  if (!values.text || values.text.length > 2000) return fail("Enter a question of up to 2,000 characters.");
  if (options.some((o) => !o || o.length > 500)) return fail("Fill in all four options (up to 500 characters each).");
  if (new Set(options).size < 4) return fail("Each option must be different.");
  if (!/^[0-3]$/.test(values.correct)) return fail("Select the correct option.");
  if (!values.topic || values.topic.length > 80) return fail("Enter a topic of up to 80 characters.");
  if (!["easy", "medium", "hard"].includes(values.difficulty)) return fail("Choose a difficulty.");
  if (!marks || marks > 20) return fail("Set marks between 1 and 20.");
  if (values.explanation.length > 2000) return fail("Keep the explanation under 2,000 characters.");
  // Set only by the "Save and approve" button, so a plain save never approves a question.
  const approve = form.get("approve") === "1";

  const changed = await changeDraft(assessmentId, async (client) => {
    const topic = await topicId(client, assessment.course_id, values.topic);
    const fields = [topic, values.text, options, Number(values.correct), values.explanation, values.difficulty, marks];
    if (id === null) {
      await client.query(
        `INSERT INTO questions (assessment_id, topic_id, text, options, correct_option, explanation,
                                difficulty, marks, source, is_approved)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'manual', TRUE)`,
        [assessmentId, ...fields],
      );
    } else {
      // Editing never approves on its own. An AI question becomes approved only when the
      // instructor chooses "Save and approve", so approval is always a deliberate step.
      // Approved questions stay approved. Matching assessment_id stops an id from someone
      // else's assessment being used.
      await client.query(
        `UPDATE questions SET topic_id = $3, text = $4, options = $5, correct_option = $6,
                explanation = $7, difficulty = $8, marks = $9,
                is_approved = is_approved OR $10::boolean
          WHERE id = $1 AND assessment_id = $2`,
        [id, assessmentId, ...fields, approve],
      );
    }
  });
  if (!changed) return fail(LOCKED);
  refresh();
  redirect(noticeHref(`/instructor/assessments/${assessmentId}`, "question-saved"));
}

export async function deleteQuestion(assessmentId: number, id: number) {
  await changeDraft(assessmentId, (client) =>
    client.query("DELETE FROM questions WHERE id = $1 AND assessment_id = $2", [id, assessmentId]),
  );
  refresh();
  redirect(noticeHref(`/instructor/assessments/${assessmentId}`, "question-deleted"));
}

/** Approves every AI question still waiting in this draft, in one step. */
export async function approveAllQuestions(assessmentId: number) {
  await changeDraft(assessmentId, (client) =>
    client.query("UPDATE questions SET is_approved = TRUE WHERE assessment_id = $1 AND is_approved = FALSE", [
      assessmentId,
    ]),
  );
  refresh();
  redirect(noticeHref(`/instructor/assessments/${assessmentId}`, "questions-approved"));
}

/** Marks an AI question as checked by the instructor. */
export async function approveQuestion(assessmentId: number, id: number) {
  await changeDraft(assessmentId, (client) =>
    client.query("UPDATE questions SET is_approved = TRUE WHERE id = $1 AND assessment_id = $2", [
      id,
      assessmentId,
    ]),
  );
  refresh();
  redirect(noticeHref(`/instructor/assessments/${assessmentId}`, "question-approved"));
}

export type GenerateInput = { topic: string; difficulty: string; material: string; count: number };
export type GenerateResult = { added: number; error?: string };

/**
 * Asks the AI for one batch of questions (up to BATCH_SIZE) and adds them to the draft,
 * unapproved. The browser calls this once per batch, so every batch is saved as it arrives
 * and a long run never has to finish inside one request.
 */
export async function generateBatch(assessmentId: number, input: GenerateInput): Promise<GenerateResult> {
  const assessment = await getOwnAssessment(assessmentId);
  const topic = String(input.topic ?? "").trim();
  const difficulty = String(input.difficulty ?? "");
  const count = Number(input.count);
  const fail = (error: string): GenerateResult => ({ added: 0, error });

  if (assessment.status !== "draft") return fail(LOCKED);
  if (!topic || topic.length > 80) return fail("Enter a topic of up to 80 characters.");
  if (!["easy", "medium", "hard"].includes(difficulty)) return fail("Choose a difficulty.");
  if (!Number.isInteger(count) || count < 1 || count > BATCH_SIZE) {
    return fail(`Ask for 1 to ${BATCH_SIZE} questions per batch.`);
  }

  let material: GenerateRequest["material"];
  const materialId = String(input.material ?? "");
  if (materialId) {
    // Matching course_id stops another course's material being used.
    const { rows } = await db.query(
      "SELECT title, notes, file_name, file_data FROM materials WHERE id = $1 AND course_id = $2",
      [parseId(materialId), assessment.course_id],
    );
    if (!rows[0]) return fail("That material no longer exists. Choose another.");
    const { title, notes, file_name, file_data } = rows[0];
    const fileText = file_name ? await extractText(file_name, file_data) : "";
    // A PDF without text is probably a scan. Only then is the file itself sent to the AI.
    const isScan = Boolean(file_name) && !fileText && fileExtension(file_name) === "pdf";
    if (file_name && !fileText && !isScan && !notes) return fail("No text could be read from that material's file.");
    material = {
      title,
      notes: [notes, fileText].filter(Boolean).join("\n\n"),
      file: isScan ? { data: file_data, type: FILE_TYPES.pdf } : null,
    };
  }

  const existing = await db.query("SELECT text FROM questions WHERE assessment_id = $1", [assessmentId]);
  let questions;
  try {
    questions = await generateQuestions({
      course: assessment.course_title,
      topic,
      difficulty,
      count,
      existing: existing.rows.map((r) => r.text),
      material,
    });
  } catch (error) {
    if (error instanceof AiError) return fail(error.message);
    throw error;
  }

  // Never save more than was asked for, even if the AI sends extra.
  const wanted = questions.slice(0, count);
  const saved = await changeDraft(assessmentId, async (client) => {
    const topicRowId = await topicId(client, assessment.course_id, topic);
    for (const q of wanted) {
      await client.query(
        `INSERT INTO questions (assessment_id, topic_id, text, options, correct_option, explanation,
                                difficulty, source, is_approved)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'ai', FALSE)`,
        [assessmentId, topicRowId, q.text, q.options, q.correct, q.explanation, difficulty],
      );
    }
  });
  if (!saved) return fail(LOCKED);
  refresh();
  return { added: wanted.length };
}
