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

// extra: 이 기기에 저장된 선생님 직접 추가 문항
export function getQuestionsByIds(ids: string[], extra: Question[] = []) {
  const map = getQuestionMap();
  for (const question of extra) map.set(question.id, question);
  return ids
    .map((id) => map.get(id))
    .filter((question): question is Question => Boolean(question));
}
