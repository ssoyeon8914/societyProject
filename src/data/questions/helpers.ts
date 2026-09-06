import type { Difficulty, Question, QuestionType } from "@/lib/types";

type Draft = {
  standardCode: string;
  type: QuestionType;
  difficulty: Difficulty;
  stem: string;
  stimulus?: string;
  choices?: string[];
  answer: string;
  accepted?: string[];
  explanation: string;
  points?: number;
};

export function makeQuestions(unitId: string, drafts: Draft[]): Question[] {
  return drafts.map((draft, index) => ({
    id: `${unitId}-q${String(index + 1).padStart(2, "0")}`,
    unitId,
    points:
      draft.points ??
      (draft.type === "short" ? 8 : draft.type === "ox" ? 4 : 5),
    standardCode: draft.standardCode,
    type: draft.type,
    difficulty: draft.difficulty,
    stem: draft.stem,
    stimulus: draft.stimulus,
    choices: draft.choices,
    answer: draft.answer,
    accepted: draft.accepted,
    explanation: draft.explanation,
  }));
}
