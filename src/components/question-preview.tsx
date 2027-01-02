import type { ReactNode } from "react";
import type { Question } from "@/lib/types";
import { choiceLabel, typeLabel } from "@/lib/builder";
import { QuestionFigure } from "@/components/question-figure";

export function QuestionMeta({ question, number, children }: { question: Question; number?: number; children?: ReactNode }) {
  return (
    <div className="mb-0.5 flex flex-wrap items-center gap-x-2.5 text-[12.5px] text-stu-sub">
      {number ? <b className="text-stu-ink">{number}번</b> : null}
      <span>{typeLabel(question.type)}</span>
      <span>{question.difficulty}</span>
      <span>{question.standardCode}</span>
      {children}
    </div>
  );
}

export function QuestionPreview({ question }: { question: Question }) {
  return (
    <div className="text-sm leading-relaxed">
      {question.stimulus ? (
        <pre className="my-1.5 rounded-lg border border-stu-line bg-stu-bg px-3 py-2.5 font-sans text-[13px] whitespace-pre-wrap">
          {question.stimulus}
        </pre>
      ) : null}
      <QuestionFigure questionId={question.id} />
      <p className="text-[14.5px] font-bold">{question.stem}</p>
      {question.type === "choice" && question.choices ? (
        <ol className="mt-1 grid gap-x-4.5 gap-y-0.5 text-[13.5px] text-[#3d4759] sm:grid-cols-2">
          {question.choices.map((choice, index) => (
            <li key={choice} className="pl-[1.35em] -indent-[1.35em]">
              {choiceLabel(index)} {choice}
            </li>
          ))}
        </ol>
      ) : null}
      {question.type === "ox" ? <p className="text-[13px] text-stu-sub">○ 맞다 / ✕ 아니다</p> : null}
      {question.type === "short" ? <p className="text-[13px] text-stu-sub">단답으로 쓰시오.</p> : null}
    </div>
  );
}
