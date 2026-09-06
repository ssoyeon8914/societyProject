import type { Question } from "@/lib/types";
import { GRADE3_QUESTIONS } from "./grade3";
import { GRADE4_QUESTIONS } from "./grade4";
import { GRADE5_QUESTIONS } from "./grade5";
import { GRADE6_QUESTIONS } from "./grade6";

export const QUESTIONS: Question[] = [
  ...GRADE3_QUESTIONS,
  ...GRADE4_QUESTIONS,
  ...GRADE5_QUESTIONS,
  ...GRADE6_QUESTIONS,
];

export function getQuestionsByUnit(unitId: string) {
  return QUESTIONS.filter((question) => question.unitId === unitId);
}

export function getQuestionMap() {
  return new Map(QUESTIONS.map((question) => [question.id, question]));
}

export function getQuestionsByIds(ids: string[]) {
  const map = getQuestionMap();
  return ids
    .map((id) => map.get(id))
    .filter((question): question is Question => Boolean(question));
}
