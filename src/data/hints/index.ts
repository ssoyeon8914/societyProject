import { GRADE3_HINTS } from "./grade3";
import { GRADE4_HINTS } from "./grade4";
import { GRADE5_HINTS } from "./grade5";
import { GRADE6_HINTS } from "./grade6";

// 오답 보기별 힌트: 문항 id → 보기 순서와 같은 배열(정답 자리는 빈 문자열).
// 문항의 보기 순서를 바꾸면 이 힌트도 같이 고쳐야 한다.
export type ChoiceHints = Record<string, string[]>;

const HINTS: ChoiceHints = {
  ...GRADE3_HINTS,
  ...GRADE4_HINTS,
  ...GRADE5_HINTS,
  ...GRADE6_HINTS,
};

export function getChoiceHints(questionId: string) {
  return HINTS[questionId];
}
