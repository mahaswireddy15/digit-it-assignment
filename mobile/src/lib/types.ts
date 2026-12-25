// Shapes of the mobile API responses (see app/api/mobile on the server).

export type AssessmentState = "open" | "in-progress" | "waiting" | "released" | "closed";

export type ListItem = {
  id: number;
  title: string;
  kind: "assessment" | "quiz";
  course: string;
  duration_minutes: number;
  questions: number;
  marks: number;
  pass_marks: number;
  state: AssessmentState;
  score: number | null;
};

export type Question = { id: number; text: string; options: string[]; marks: number };

export type Answered = Question & { correct_option: number; explanation: string; selected_option: number | null };

export type Detail = {
  id: number;
  title: string;
  kind: "assessment" | "quiz";
  course: string;
  instructions: string;
  duration_minutes: number;
  pass_marks: number;
  marks: number;
  question_count: number;
  state: AssessmentState;
  attempt_id: number | null;
  remaining_ms?: number;
  picks?: Record<string, number>;
  questions?: Question[] | Answered[];
  score?: number | null;
  total?: number;
  passed?: boolean;
  topics?: { topic: string; earned: number; total: number; percent: number; isWeak: boolean }[];
};
