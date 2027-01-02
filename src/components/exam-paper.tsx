import type { Question, Unit } from "@/lib/types";
import { choiceLabel } from "@/lib/builder";
import { QuestionFigure } from "@/components/question-figure";

export function ExamPaper({
  units,
  questions,
  schoolName,
  gradeClass,
  title,
  minutes,
  includeNameField,
  showAnswers,
}: {
  units: Unit[];
  questions: Question[];
  schoolName: string;
  gradeClass: string;
  title: string;
  minutes: number;
  includeNameField: boolean;
  showAnswers?: boolean;
}) {
  const total = questions.reduce((sum, question) => sum + question.points, 0);
  const [first] = units;
  const sameSemester = units.every((unit) => unit.semester === first.semester);
  const unitLine =
    units.length === 1
      ? `${first.number}단원 ${first.title}`
      : units.map((unit) => `${unit.number}. ${unit.title}`).join(" · ");

  return (
    <article className="print-paper [overflow-wrap:normal] [word-break:normal] rounded-2xl border border-border bg-white p-5 text-zinc-900 shadow-sm sm:p-8">
      <header className="mb-6 border-b border-zinc-300 pb-4 text-center">
        <p className="text-xs tracking-[0.2em] text-zinc-500">
          {schoolName || "학교명"} · {first.grade}학년{" "}
          {sameSemester ? `${first.semester}학기 ` : ""}사회
        </p>
        <h1
          className="mt-2 text-2xl font-semibold tracking-tight"
          style={{ fontFamily: "var(--font-exam), serif" }}
        >
          {title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {unitLine}
          {showAnswers ? " · 정답과 해설" : ""}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <Info label="학년 반" value={gradeClass || "   년   반"} />
          <Info label="제한 시간" value={`${minutes}분`} />
          <Info label="만점" value={`${total}점`} />
          {includeNameField ? <Info label="이름" value="______________" /> : (
            <Info label="문항 수" value={`${questions.length}문항`} />
          )}
        </div>
      </header>

      {questions.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-zinc-500">
          아직 고른 문항이 없습니다. 문항 은행에서 문항을 선택해 주세요.
        </p>
      ) : (
        <ol className="space-y-6">
          {questions.map((question, index) => (
            <li key={question.id} className="text-sm leading-7">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold">
                  {index + 1}. ({question.points}점)
                </span>
                {showAnswers ? (
                  <span className="text-xs text-emerald-800">
                    {question.standardCode} · {question.difficulty}
                  </span>
                ) : null}
              </div>
              {question.stimulus ? (
                <div className="my-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-3 whitespace-pre-wrap">
                  {question.stimulus}
                </div>
              ) : null}
              <QuestionFigure questionId={question.id} />
              <p className="mt-1">{question.stem}</p>
              {question.type === "choice" && question.choices ? (
                <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                  {question.choices.map((choice, choiceIndex) => (
                    <li key={choice}>
                      {choiceLabel(choiceIndex)} {choice}
                    </li>
                  ))}
                </ul>
              ) : null}
              {question.type === "ox" && !showAnswers ? (
                <p className="mt-2 tracking-[1em]">○ / ✕</p>
              ) : null}
              {question.type === "short" && !showAnswers ? (
                <div className="mt-3 h-10 border-b border-dotted border-zinc-400" />
              ) : null}
              {showAnswers ? (
                <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-[13px] leading-6 text-emerald-950">
                  <p>
                    <span className="font-semibold">정답</span>{" "}
                    {formatDisplayAnswer(question)}
                  </p>
                  <p className="mt-1 text-emerald-900/80">{question.explanation}</p>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 px-3 py-2 text-left">
      <p className="text-[11px] text-zinc-500">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function formatDisplayAnswer(question: Question) {
  if (question.type === "choice" && question.choices) {
    const index = Number(question.answer);
    return `${choiceLabel(index)} ${question.choices[index] ?? ""}`;
  }
  if (question.type === "ox") {
    return question.answer === "O" ? "○ 맞다" : "✕ 아니다";
  }
  return question.answer;
}
