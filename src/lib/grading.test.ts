import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/data/questions";
import { gradeAnswer, isOpenShort } from "@/lib/grading";

const find = (answer: string) => QUESTIONS.find((question) => question.type === "short" && question.answer === answer)!;

describe("gradeAnswer", () => {
  it("단답은 띄어쓰기와 대소문자를 무시한다", () => {
    expect(gradeAnswer(find("답사"), " 답 사 ")).toBe(true);
  });
  it("인정 답안도 맞게 본다", () => {
    expect(gradeAnswer(find("답사"), "현장 체험")).toBe(true);
  });
  it("빈 답과 틀린 답은 틀리게 본다", () => {
    expect(gradeAnswer(find("답사"), "")).toBe(false);
    expect(gradeAnswer(find("답사"), "견문")).toBe(false);
  });
  it("객관식·OX는 정답 값과 같아야 한다", () => {
    const choice = QUESTIONS.find((question) => question.type === "choice")!;
    expect(gradeAnswer(choice, choice.answer)).toBe(true);
    expect(gradeAnswer(choice, String((Number(choice.answer) + 1) % 4))).toBe(false);
  });
});

describe("단답: 용어 문항", () => {
  const mountains = find("태백산맥");
  it("정답 뒤에 끝말이 붙은 것까지만 맞게 본다", () => {
    expect(gradeAnswer(mountains, "태백산맥")).toBe(true);
    expect(gradeAnswer(mountains, "태백 산맥이요.")).toBe(true);
    expect(gradeAnswer(mountains, "태백산맥입니다")).toBe(true);
    expect(gradeAnswer(mountains, "태백")).toBe(true);
    expect(gradeAnswer(find("안건"), "안건이라고 해요")).toBe(true);
    expect(gradeAnswer(find("지게"), "지게라고 합니다")).toBe(true);
  });
  it("정답을 부정하거나 여러 답을 늘어놓으면 틀리게 본다", () => {
    expect(gradeAnswer(mountains, "태백산맥이 아니다")).toBe(false);
    expect(gradeAnswer(mountains, "소백산맥 태백산맥")).toBe(false);
    expect(gradeAnswer(mountains, "태백산맥인지 모르겠어요")).toBe(false);
    expect(gradeAnswer(mountains, "태백산맥과 소백산맥")).toBe(false);
  });
});

describe("단답: 열린 문항", () => {
  const saving = find("에너지 절약");
  it("문장 속에 핵심어가 있으면 맞게 본다", () => {
    expect(gradeAnswer(saving, "집에서 전기를 절약하기")).toBe(true);
    expect(gradeAnswer(saving, "일회용품 분리배출을 잘 한다")).toBe(true);
  });
  it("모른다는 답은 핵심어가 섞여도 틀리게 본다", () => {
    expect(gradeAnswer(saving, "절약? 잘 모르겠어요")).toBe(false);
    expect(gradeAnswer(saving, "모름")).toBe(false);
  });
});

describe("단답 문항 데이터", () => {
  const shorts = QUESTIONS.filter((question) => question.type === "short");
  it("정답과 인정 답안은 모두 맞게 채점된다", () => {
    for (const question of shorts) {
      for (const answer of [question.answer, ...(question.accepted ?? [])]) {
        expect(gradeAnswer(question, answer), `${question.id} ${answer}`).toBe(true);
      }
    }
  });
  it("용어 문항은 모두 '쓰시오'로 끝나는 한 가지 답을 묻는다", () => {
    const terms = shorts.filter((question) => !isOpenShort(question));
    expect(terms.length).toBeGreaterThan(70);
    for (const question of terms) expect(question.stem, question.id).toMatch(/쓰시오\.$/);
  });
});
