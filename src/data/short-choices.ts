import { seededRandom } from "@/lib/builder";
import type { Question } from "@/lib/types";

// 3학년 단답을 보기에서 고르게 할 때 쓰는 오답 보기 3개.
// 열린 문항(생활 속 예 쓰기)은 문항의 예시 답을 정답 보기로 쓴다. 오답은 실제로 틀린 것만 둔다.
const DISTRACTORS: Record<string, [string, string, string]> = {
  "g3-01-q03": ["혼자 마음속으로만 생각하기", "장소의 주소만 알려 주기", "친구의 느낌을 그대로 따라 하기"],
  "g3-01-q07": ["학교에 가지 않기", "좁은 길에서 뛰어다니기", "위험한 곳을 모른 척하기"],
  "g3-01-q12": ["무시", "고집", "놀림"],
  "g3-01-q18": ["큰 소리로 떠들기", "시설에 낙서하기", "줄을 서지 않고 먼저 쓰기"],
  "g3-01-q19": ["놀이터를 없애 달라고 하기", "한낮에만 골라서 놀기", "불편해도 참고 그냥 두기"],
  "g3-02-q03": ["좋아하는 색깔", "친구의 이름", "우리 집 주소"],
  "g3-02-q07": ["오늘 날씨 예보", "새로 산 장난감", "내일 급식 차림표"],
  "g3-02-q11": ["내년", "어제", "올해"],
  "g3-02-q16": ["맷돌", "다듬잇돌", "호롱불"],
  "g3-02-q20": ["관찰", "답사", "설문 조사"],
  "g3-03-q03": ["편지를 손으로 써서 보내기", "호롱불로 방을 밝히기", "우물에서 물을 길어 오기"],
  "g3-03-q07": ["말투를 흉내 내며 놀리기", "다른 나라 말을 못 쓰게 하기", "놀이에 끼워 주지 않기"],
  "g3-03-q13": ["고령화", "저출산", "정보화"],
  "g3-03-q19": ["다른 나라 친구와 놀지 않기", "우리 문화만 좋다고 주장하기", "다른 나라 책은 읽지 않기"],
  "g3-03-q20": ["자연환경", "교통수단", "지형"],
  "g3-04-q04": ["가마", "나룻배", "달구지"],
  "g3-04-q07": ["봉수", "파발", "서찰"],
  "g3-04-q11": ["쥐불놀이", "강강술래", "윷놀이"],
  "g3-04-q13": ["세배", "김장", "줄다리기"],
  "g3-04-q17": ["배", "기차", "자동차"],
  "g3-02-q21": ["연대", "시대", "일주일"],
  "g3-02-q26": ["화로", "다리미", "멍석"],
  "g3-02-q27": ["맷돌", "멍석", "지게"],
  "g3-02-q33": ["대형 마트", "편의점", "백화점"],
  "g3-03-q22": ["방문 판매", "전통 시장", "물물 교환"],
  "g3-04-q23": ["쥐불놀이", "널뛰기", "제기차기"],
  "g3-04-q28": ["시내버스", "택시", "자전거"],
  "g3-04-q31": ["봉수", "편지", "신문고"],
};

export function hasShortChoices(questionId: string) {
  return questionId in DISTRACTORS;
}

// 단답 문항을 4지선다로 바꾼다. 보기 순서는 문항마다 늘 같다(이어 풀기·다시 풀기에도 그대로).
export function asChoiceQuestion(question: Question): Question | null {
  const wrong = DISTRACTORS[question.id];
  if (question.type !== "short" || !wrong) return null;
  const random = seededRandom(`short-choice:${question.id}`);
  const choices = [question.answer, ...wrong];
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return {
    ...question,
    type: "choice",
    stem: question.stem.replace(/(한 가지 )?쓰시오\.?$/, "고르시오."),
    choices,
    answer: String(choices.indexOf(question.answer)),
    accepted: undefined,
  };
}
