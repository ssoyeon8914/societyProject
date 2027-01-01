import type { Question } from "@/lib/types";

// 문제를 소리 내어 읽기 좋은 문장으로 바꾼다(브라우저 음성 합성용).
const CIRCLED: Record<string, string> = { "㉠": "기역", "㉡": "니은", "㉢": "디귿", "㉣": "리을" };
const JAMO: Record<string, string> = { ㄱ: "기역", ㄴ: "니은", ㄷ: "디귿", ㄹ: "리을" };

export function speechText(text: string) {
  return text
    .replace(/\(\s*([㉠-㉣])\s*\)/g, (_, mark: string) => ` 빈칸 ${CIRCLED[mark]} `)
    .replace(/[㉠-㉣]/g, (mark) => CIRCLED[mark])
    .replace(/(^|[\s>→])([ㄱ-ㄹ])(?=\s*[.,→]|\s*$)/gm, (_, lead: string, jamo: string) => `${lead}${JAMO[jamo]}`)
    .replace(/→/g, ", 그다음, ")
    .replace(/℃/g, "도")
    .replace(/(\d)\s*~\s*(\d)/g, "$1에서 $2")
    .replace(/[·/]/g, ", ")
    .replace(/[[\]]/g, " ")
    .replace(/\n+/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}

export function questionSpeech(question: Question) {
  const parts: string[] = [];
  if (question.stimulus) parts.push(`자료. ${speechText(question.stimulus)}.`);
  parts.push(speechText(question.stem));
  if (question.type === "choice" && question.choices) {
    question.choices.forEach((choice, index) => parts.push(`${index + 1}번, ${speechText(choice)}.`));
  } else if (question.type === "ox") {
    parts.push("맞으면 오, 틀리면 엑스를 고르세요.");
  } else {
    parts.push("답을 써 주세요.");
  }
  return parts.join(" ");
}
