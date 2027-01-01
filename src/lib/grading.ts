import type { Question } from "@/lib/types";

// 스테이지와 단원 평가가 같은 기준으로 채점한다.
//
// 단답은 두 종류로 나눠 본다.
// - 용어 문항("…을 무엇이라고 하는지 쓰시오"): 정답·인정 답안과 같아야 한다. 뒤에 붙는 끝말(이다·입니다·요 등)만 허용한다.
//   핵심어가 들어 있기만 하면 맞게 보면 "태백산맥이 아니다", "소백산맥 태백산맥"처럼 틀린 답도 맞게 된다.
// - 열린 문항("…의 예를 한 가지 쓰시오"): 문장으로 써도 핵심어가 들어 있으면 맞게 본다.
//   다만 "모르겠어요"처럼 모른다는 답은 핵심어가 섞여 있어도 틀리게 본다.
const OPEN_STEM = /한 가지|두 가지|예를|방법을|까닭을|이유를/;
// 용어 뒤에 붙어도 되는 끝말: "지게예요", "세기입니다", "안건이라고 해요" 등(띄어쓰기는 이미 지운 상태).
const ENDING =
  /^(?:(?:이)?라고(?:해요|합니다|한다|함|해|불러요|부릅니다|부른다)?|이다|다|입니다|이에요|예요|에요|이요|요|야|이야|임|이죠|죠|이지요|을|를|이|가|은|는|)$/;
const DONT_KNOW = /모르|몰라|모름/;

export function isOpenShort(question: Pick<Question, "type" | "stem">) {
  return question.type === "short" && OPEN_STEM.test(question.stem);
}

export function gradeAnswer(question: Question, raw: string) {
  const value = raw.trim();
  if (!value) return false;
  if (question.type === "choice" || question.type === "ox") {
    return value === question.answer;
  }
  const haystack = normalize(value);
  const needles = [question.answer, ...(question.accepted ?? [])].map(normalize).filter(Boolean);
  if (!isOpenShort(question)) {
    return needles.some((needle) => haystack.startsWith(needle) && ENDING.test(haystack.slice(needle.length)));
  }
  if (DONT_KNOW.test(haystack) && !needles.some((needle) => DONT_KNOW.test(needle))) return false;
  // 답의 일부만 적은 경우는 인정하지 않는다. 한 글자 핵심어는 그 글자만 적었을 때만 인정한다.
  return needles.some((needle) => haystack === needle || (needle.length >= 2 && haystack.includes(needle)));
}

function normalize(value: string) {
  return value.replace(/[\s.,!?~·'"“”‘’]+/g, "").toLowerCase();
}
