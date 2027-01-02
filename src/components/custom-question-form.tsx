"use client";

import { useState } from "react";
import { Field, PLAIN_BTN, Segment, T_INPUT, tBtn } from "@/components/teacher-ui";
import { choiceLabel, typeLabel } from "@/lib/builder";
import { CUSTOM_POINTS, createCustomQuestionId } from "@/lib/custom-questions";
import type { Difficulty, Question, QuestionType, Unit } from "@/lib/types";
import { cn } from "@/lib/utils";

const DIFFICULTIES: Difficulty[] = ["기초", "기본", "심화"];
const TYPES = (["choice", "ox", "short"] as const).map((value) => ({ value, label: typeLabel(value) }));
const TEXTAREA = cn(T_INPUT, "py-2 leading-normal");
const RADIO = "size-4.5 shrink-0 accent-stu-ink";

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
    <div className="mb-4 grid gap-3 rounded-(--stu-r) border-[1.5px] border-stu-line-2 p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold">{initial ? "직접 추가한 문항 고치기" : "문항 직접 추가"}</h2>
        <Segment label="문항 유형" options={TYPES} value={type} onChange={setType} />
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <Field label="성취기준">
          <select className={T_INPUT} value={standardCode} onChange={(event) => setStandardCode(event.target.value)}>
            {unit.standards.map((standard) => (
              <option key={standard.code} value={standard.code}>
                {standard.code} {standard.text}
              </option>
            ))}
          </select>
        </Field>
        <Field label="난이도">
          <select
            className={T_INPUT}
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as Difficulty)}
          >
            {DIFFICULTIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="발문">
        <textarea
          rows={2}
          className={TEXTAREA}
          value={stem}
          placeholder="예: 우리 고장의 옛이야기를 알 수 있는 방법으로 알맞은 것은 무엇일까요?"
          onChange={(event) => setStem(event.target.value)}
        />
      </Field>
      <Field label="자료(선택)">
        <textarea
          rows={2}
          className={TEXTAREA}
          value={stimulus}
          placeholder="문항 위에 상자로 보여 줄 글이나 표가 있으면 적어 주세요."
          onChange={(event) => setStimulus(event.target.value)}
        />
      </Field>
      {type === "choice" ? (
        <div className="grid gap-1.5 text-[12.5px]">
          <b>보기 · 정답인 보기의 동그라미를 고르세요</b>
          {choices.map((choice, index) => {
            const answer = choiceAnswer === String(index);
            return (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="custom-choice-answer"
                  checked={answer}
                  onChange={() => setChoiceAnswer(String(index))}
                  className={RADIO}
                  aria-label={`${index + 1}번을 정답으로`}
                />
                <span>{choiceLabel(index)}</span>
                <input
                  aria-label={`${index + 1}번 보기`}
                  className={cn(T_INPUT, answer && "border-stu-ink")}
                  value={choice}
                  onChange={(event) =>
                    setChoices((current) => current.map((item, i) => (i === index ? event.target.value : item)))
                  }
                />
                {answer ? <b className="shrink-0 text-stu-ok">정답</b> : null}
              </div>
            );
          })}
        </div>
      ) : null}
      {type === "ox" ? (
        <div className="flex items-center gap-4 text-sm">
          <b className="text-[12.5px]">정답</b>
          {(["O", "X"] as const).map((item) => (
            <label key={item} className="flex min-h-9 items-center gap-1.5">
              <input
                type="radio"
                name="custom-ox-answer"
                checked={oxAnswer === item}
                onChange={() => setOxAnswer(item)}
                className={RADIO}
              />
              {item === "O" ? "○ 맞다" : "✕ 아니다"}
            </label>
          ))}
        </div>
      ) : null}
      {type === "short" ? (
        <Field label="정답">
          <input className={T_INPUT} value={shortAnswer} onChange={(event) => setShortAnswer(event.target.value)} />
        </Field>
      ) : null}
      <Field label="해설(선택)">
        <textarea rows={2} className={TEXTAREA} value={explanation} onChange={(event) => setExplanation(event.target.value)} />
      </Field>
      {error ? <p role="alert" className="text-[12.5px] text-stu-rev">{error}</p> : null}
      <div className="flex gap-2">
        <button type="button" onClick={submit} className={tBtn()}>
          {initial ? "고친 내용 저장" : "문항 추가"}
        </button>
        <button type="button" onClick={onCancel} className={PLAIN_BTN}>
          취소
        </button>
      </div>
    </div>
  );
}
