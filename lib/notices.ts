// Short messages shown after an action. An action that changes something redirects to its page
// with ?notice=<key>, and the banner in the signed-in layout shows the text for that key.
// Unknown keys show nothing. This file has no server-only code, so both the server actions and
// the banner can import it.

export const NOTICES = {
  "user-activated": { type: "success", text: "The account is active again." },
  "user-deactivated": { type: "success", text: "The account is deactivated and has been signed out." },
  "own-account": { type: "error", text: "You cannot deactivate your own account." },
  "course-activated": { type: "success", text: "The course is active again." },
  "course-archived": { type: "success", text: "The course is archived. It is hidden from instructors and students." },
  "students-enrolled": { type: "success", text: "The selected students were added to the course." },
  "students-not-enrolled": { type: "error", text: "No students were added. Choose active students who are not already enrolled." },
  "student-removed": { type: "success", text: "The student was removed from the course." },
  "material-saved": { type: "success", text: "The material was saved." },
  "material-deleted": { type: "success", text: "The material was deleted." },
  "assessment-saved": { type: "success", text: "The assessment was created. Add questions, then publish it." },
  "assessment-published": { type: "success", text: "The assessment is published and students can take it." },
  "publish-blocked": { type: "error", text: "The assessment was not published. Fix the problems listed below first." },
  "assessment-returned": { type: "success", text: "The assessment is back in draft. You can edit it again." },
  "return-blocked": { type: "error", text: "The assessment was not returned to draft, because a student has already started it." },
  "results-released": { type: "success", text: "Results are now visible to students. The assessment is closed to new attempts." },
  "results-blocked": { type: "error", text: "Results were not released. The assessment must be published, have attempts, and have no one still taking it." },
  "assessment-deleted": { type: "success", text: "The assessment was deleted." },
  "question-saved": { type: "success", text: "The question was saved." },
  "question-deleted": { type: "success", text: "The question was deleted." },
  "questions-approved": { type: "success", text: "All AI questions in this assessment are approved." },
  "question-approved": { type: "success", text: "The question is approved and will be included when the assessment is published." },
  "project-deleted": { type: "success", text: "The project was deleted." },
  "project-not-deleted": { type: "error", text: "The project was not deleted, because students have already submitted work for it." },
} as const;

export type NoticeKey = keyof typeof NOTICES;

/** The address of a page with a notice shown on it. */
export function noticeHref(path: string, key: NoticeKey): string {
  return `${path}?notice=${key}`;
}

export function noticeFor(key: string | null): (typeof NOTICES)[NoticeKey] | null {
  return key !== null && Object.hasOwn(NOTICES, key) ? NOTICES[key as NoticeKey] : null;
}
