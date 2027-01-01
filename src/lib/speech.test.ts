import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/data/questions";
import { questionSpeech, speechText } from "@/lib/speech";

describe("읽어 주기 문장", () => {
  it("기호를 읽기 좋게 바꾼다", () => {
    expect(speechText("종류: ( ㉠ )")).toBe("종류: 빈칸 기역");
    expect(speechText("ㄴ → ㄷ")).toBe("니은 , 그다음, 디귿");
    expect(speechText("약 -2℃")).toBe("약 -2도");
    expect(speechText("건물·유물")).toBe("건물, 유물");
  });

  it("보기에 번호를 붙인다", () => {
    const q = QUESTIONS.find((x) => x.id === "g4-05-q01")!;
    expect(questionSpeech(q)).toMatch(/1번, 등고선\. 2번, 축척\. 3번, 범례\. 4번, 방위표\.$/);
  });

  it("모든 문항이 읽기 어려운 기호 없이 만들어진다", () => {
    for (const q of QUESTIONS) {
      const text = questionSpeech(q);
      expect(text.length, q.id).toBeGreaterThan(5);
      expect(text, q.id).not.toMatch(/[㉠-㉣→℃[\]]/);
    }
  });
});
