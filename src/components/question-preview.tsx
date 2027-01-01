import type { Question } from "@/lib/types";
import { choiceLabel } from "@/lib/builder";
import { QuestionFigure } from "@/components/question-figure";

export function QuestionPreview({ question }: { question: Question }) {
  return (
    <div className="space-y-2 text-sm leading-7">
      {question.stimulus ? (
        <pre className="rounded-lg bg-muted/70 p-3 whitespace-pre-wrap font-sans text-[13px]">
          {question.stimulus}
        </pre>
      ) : null}
      <QuestionFigure questionId={question.id} />
      <p className="font-medium">{question.stem}</p>
      {question.type === "choice" && question.choices ? (
        <ol className="grid gap-1 sm:grid-cols-2">
          {question.choices.map((choice, index) => (
            <li key={choice} className="text-muted-foreground">
              {choiceLabel(index)} {choice}
            </li>
          ))}
        </ol>
      ) : null}
      {question.type === "ox" ? (
        <p className="text-muted-foreground">○ 맞다 / ✕ 아니다</p>
      ) : null}
      {question.type === "short" ? (
        <p className="text-muted-foreground">단답으로 쓰시오.</p>
      ) : null}
    </div>
  );
}
