"use server";

import { revalidatePath } from "next/cache";
import type { Picks } from "@/lib/attempts";
import { requireRole } from "@/lib/auth";
import {
  loadAttemptFor,
  saveAnswersFor,
  startAttemptFor,
  submitAttemptFor,
} from "@/lib/attempt-service";

const refresh = () => revalidatePath("/student", "layout");

/** Starts the student's only attempt. Does nothing if they already have one. */
export async function startAttempt(assessmentId: number) {
  const user = await requireRole("student");
  await startAttemptFor(user.id, assessmentId);
  refresh();
}

/** Saves picks during the attempt. Returns false once time is up or it was submitted. */
export async function saveAnswers(attemptId: number, picks: Picks): Promise<boolean> {
  const user = await requireRole("student");
  return saveAnswersFor(user.id, attemptId, picks);
}

/** Submits and grades. A second submission finds no running attempt and changes nothing. */
export async function submitAttempt(attemptId: number, unsaved: Picks) {
  const user = await requireRole("student");
  await submitAttemptFor(user.id, attemptId, unsaved);
  refresh();
}

/** The server's view of a running attempt, or null when it has ended. */
export async function loadAttempt(attemptId: number) {
  const user = await requireRole("student");
  return loadAttemptFor(user.id, attemptId);
}
