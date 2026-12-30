"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { choiceLabel, typeLabel } from "@/lib/builder";
import { cn } from "@/lib/utils";
import type { Question } from "@/lib/types";

export default function PracticePage() {
  const params = useParams<{ unitId: string }>();
  const unit = getUnit(params.unitId);
  const questions = getQuestionsByUnit(params.unitId);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const results = useMemo(
    () =>
      questions.map((question) => ({
        question,
        correct: gradeAnswer(question, answers[question.id] ?? ""),
      })),
    [answers, questions],
  );
  const score = results.filter((item) => item.correct).length;

  if (!unit) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-sm text-muted-foreground">
        단원을 찾을 수 없습니다.{" "}
        <Link href="/" className="text-primary underline">
          홈으로
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          홈
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={`/unit/${unit.id}`} className="hover:text-foreground">
          {unit.title}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">연습 풀이</span>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight">연습 풀이</h1>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">
        {unit.grade}학년 「{unit.title}」 문항을 풀어 보세요. 채점하기 전에는 답을 고칠
        수 있고, 채점 결과는 따로 저장되지 않습니다.
      </p>

      {questions.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed p-8 text-sm text-muted-foreground">
          연습할 문항이 없습니다.
        </p>
      ) : (
        <form
          className="mt-6 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
          }}
        >
          {questions.map((question, index) => {
            const result = submitted
              ? results.find((item) => item.question.id === question.id)
              : undefined;
            return (
              <section
                key={question.id}
                className={cn(
                  "rounded-2xl border bg-card p-4 shadow-sm",
                  result?.correct === true && "border-emerald-300",
                  result?.correct === false && "border-destructive/40",
                )}
              >
                <div className="mb-2 flex flex-wrap gap-1.5">
                  <Badge variant="outline">{index + 1}번</Badge>
                  <Badge variant="outline">{typeLabel(question.type)}</Badge>
                  {submitted ? (
                    <Badge variant={result?.correct ? "secondary" : "destructive"}>
                      {result?.correct ? "정답" : "오답"}
                    </Badge>
                  ) : null}
                </div>
                {question.stimulus ? (
                  <pre className="mb-2 rounded-lg bg-muted p-3 whitespace-pre-wrap font-sans text-sm">
                    {question.stimulus}
                  </pre>
                ) : null}
                <p className="text-sm leading-7 font-medium">{question.stem}</p>
                <AnswerInput
                  question={question}
                  value={answers[question.id] ?? ""}
                  disabled={submitted}
                  onChange={(value) =>
                    setAnswers((current) => ({ ...current, [question.id]: value }))
                  }
                />
                {submitted ? (
                  <p className="mt-3 rounded-lg bg-muted p-3 text-xs leading-6">
                    <span className="font-medium">해설</span> {question.explanation}
                  </p>
                ) : null}
              </section>
            );
          })}
          <div className="flex flex-wrap items-center gap-3">
            {submitted ? (
              <>
                <p className="text-sm font-medium">
                  {questions.length}문항 중 {score}문항 맞았습니다.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSubmitted(false);
                    setAnswers({});
                  }}
                >
                  다시 풀기
                </Button>
              </>
            ) : (
              <Button type="submit" size="lg">
                채점하기
              </Button>
            )}
          </div>
        </form>
      )}
    </main>
  );
}

function AnswerInput({
  question,
  value,
  onChange,
  disabled,
}: {
  question: Question;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  if (question.type === "choice" && question.choices) {
    return (
      <div className="mt-3 grid gap-2">
        {question.choices.map((choice, index) => {
          const key = String(index);
          return (
            <label
              key={choice}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                value === key ? "border-primary bg-primary/5" : "border-border",
              )}
            >
              <input
                type="radio"
                name={question.id}
                className="accent-primary"
                checked={value === key}
                disabled={disabled}
                onChange={() => onChange(key)}
              />
              {choiceLabel(index)} {choice}
            </label>
          );
        })}
      </div>
    );
  }
  if (question.type === "ox") {
    return (
      <div className="mt-3 flex gap-2">
        {["O", "X"].map((item) => (
          <Button
            key={item}
            type="button"
            variant={value === item ? "default" : "outline"}
            disabled={disabled}
            onClick={() => onChange(item)}
          >
            {item === "O" ? "○ 맞다" : "✕ 아니다"}
          </Button>
        ))}
      </div>
    );
  }
  return (
    <Input
      className="mt-3"
      placeholder="답을 적어 주세요"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function gradeAnswer(question: Question, raw: string) {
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
