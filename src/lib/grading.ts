import type { Question } from "@/lib/types";

// 스테이지와 단원 평가가 같은 기준으로 채점한다.
export function gradeAnswer(question: Question, raw: string) {
  const value = raw.trim();
  if (!value) return false;
  if (question.type === "choice" || question.type === "ox") {
    return value === question.answer;
  }
  const haystack = normalize(value);
  const needles = [question.answer, ...(question.accepted ?? [])].map(normalize);
  // 답의 일부만 적은 경우는 인정하지 않는다. 한 글자 핵심어는 그 글자만 적었을 때만 인정한다.
  return needles.some(
    (needle) =>
      needle.length > 0 &&
      (haystack === needle || (needle.length >= 2 && haystack.includes(needle))),
  );
}

function normalize(value: string) {
  return value.replace(/\s+/g, "").toLowerCase();
}
