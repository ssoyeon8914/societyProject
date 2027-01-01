"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { choiceLabel, typeLabel } from "@/lib/builder";
import { CUSTOM_POINTS, createCustomQuestionId } from "@/lib/custom-questions";
import type { Difficulty, Question, QuestionType, Unit } from "@/lib/types";

const DIFFICULTIES: Difficulty[] = ["기초", "기본", "심화"];
const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring";

// 빈 칸·중복 보기를 걸러 저장 전에 알려 준다. 문제가 없으면 빈 문자열.
function validate(question: Question) {
  if (!question.stem) return "발문을 적어 주세요.";
  if (question.type === "choice") {
    const choices = question.choices ?? [];
    if (choices.some((choice) => !choice)) return "보기 4개를 모두 적어 주세요.";
    if (new Set(choices).size !== choices.length) return "같은 보기가 있습니다.";
  }
  if (question.type === "short" && !question.answer) return "정답을 적어 주세요.";
  return "";
}

export function CustomQuestionForm({
  unit,
  initial,
  onSave,
  onCancel,
}: {
  unit: Unit;
  initial?: Question;
  onSave: (question: Question) => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState<QuestionType>(initial?.type ?? "choice");
  const [standardCode, setStandardCode] = useState(
    initial?.standardCode ?? unit.standards[0]?.code ?? "",
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(initial?.difficulty ?? "기본");
  const [stem, setStem] = useState(initial?.stem ?? "");
  const [stimulus, setStimulus] = useState(initial?.stimulus ?? "");
  const [choices, setChoices] = useState<string[]>(
    initial?.choices ?? ["", "", "", ""],
  );
  const [choiceAnswer, setChoiceAnswer] = useState(
    initial?.type === "choice" ? initial.answer : "0",
  );
  const [oxAnswer, setOxAnswer] = useState(initial?.type === "ox" ? initial.answer : "O");
  const [shortAnswer, setShortAnswer] = useState(
    initial?.type === "short" ? initial.answer : "",
  );
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [error, setError] = useState("");

  function submit() {
    const question: Question = {
      id: initial?.id ?? createCustomQuestionId(),
      unitId: unit.id,
      standardCode,
      type,
      difficulty,
      stem: stem.trim(),
      ...(stimulus.trim() ? { stimulus: stimulus.trim() } : {}),
      ...(type === "choice" ? { choices: choices.map((choice) => choice.trim()) } : {}),
      answer:
        type === "choice" ? choiceAnswer : type === "ox" ? oxAnswer : shortAnswer.trim(),
      explanation: explanation.trim(),
      points: CUSTOM_POINTS[type],
    };
    const message = validate(question);
    if (message) {
      setError(message);
      return;
    }
    onSave(question);
  }

  return (
    <div className="grid gap-3 rounded-2xl border border-primary/30 bg-card p-4 text-sm shadow-sm">
      <p className="font-semibold">{initial ? "직접 추가한 문항 고치기" : "문항 직접 추가"}</p>
      <div className="flex flex-wrap gap-1">
        {(["choice", "ox", "short"] as const).map((item) => (
          <Button
            key={item}
            size="sm"
            variant={type === item ? "default" : "outline"}
            onClick={() => setType(item)}
          >
            {typeLabel(item)}
          </Button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
        <label className="grid gap-1 text-xs">
          성취기준
          <select
            className={selectClass}
            value={standardCode}
            onChange={(event) => setStandardCode(event.target.value)}
          >
            {unit.standards.map((standard) => (
              <option key={standard.code} value={standard.code}>
                {standard.code} {standard.text}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          난이도
          <select
            className={selectClass}
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as Difficulty)}
          >
            {DIFFICULTIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="grid gap-1 text-xs">
        발문
        <Textarea
          value={stem}
          placeholder="예: 우리 고장의 옛이야기를 알 수 있는 방법으로 알맞은 것은 무엇일까요?"
          onChange={(event) => setStem(event.target.value)}
        />
      </label>
      <label className="grid gap-1 text-xs">
        자료(선택)
        <Textarea
          value={stimulus}
          placeholder="문항 위에 상자로 보여 줄 글이나 표가 있으면 적어 주세요."
          onChange={(event) => setStimulus(event.target.value)}
        />
      </label>
      {type === "choice" ? (
        <div className="grid gap-1.5 text-xs">
          보기(정답 하나를 고르세요)
          {choices.map((choice, index) => (
            <label key={index} className="flex items-center gap-2">
              <input
                type="radio"
                name="custom-choice-answer"
                checked={choiceAnswer === String(index)}
                onChange={() => setChoiceAnswer(String(index))}
                className="accent-primary"
                aria-label={`${index + 1}번을 정답으로`}
              />
              <span>{choiceLabel(index)}</span>
              <Input
                value={choice}
                onChange={(event) =>
                  setChoices((current) =>
                    current.map((item, i) => (i === index ? event.target.value : item)),
                  )
                }
              />
            </label>
          ))}
        </div>
      ) : null}
      {type === "ox" ? (
        <div className="flex items-center gap-4 text-xs">
          정답
          {(["O", "X"] as const).map((item) => (
            <label key={item} className="flex items-center gap-1">
              <input
                type="radio"
                name="custom-ox-answer"
                checked={oxAnswer === item}
                onChange={() => setOxAnswer(item)}
                className="accent-primary"
              />
              {item === "O" ? "○ 맞다" : "✕ 아니다"}
            </label>
          ))}
        </div>
      ) : null}
      {type === "short" ? (
        <label className="grid gap-1 text-xs">
          정답
          <Input value={shortAnswer} onChange={(event) => setShortAnswer(event.target.value)} />
        </label>
      ) : null}
      <label className="grid gap-1 text-xs">
        해설(선택)
        <Textarea value={explanation} onChange={(event) => setExplanation(event.target.value)} />
      </label>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <Button onClick={submit}>{initial ? "고친 내용 저장" : "문항 추가"}</Button>
        <Button variant="outline" onClick={onCancel}>
          취소
        </Button>
      </div>
    </div>
  );
}
