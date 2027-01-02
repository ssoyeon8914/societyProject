"use client";

import { useState } from "react";
import { pickClass } from "@/components/learn/ui";
import { QuestionMeta, QuestionPreview } from "@/components/question-preview";
import { PAGE, Segment } from "@/components/teacher-ui";
import { TYPE_TABS, type TypeFilter } from "@/lib/builder";
import type { Question, Unit } from "@/lib/types";
import { cn } from "@/lib/utils";

// 단원의 성취기준과 문항 은행. 성취기준과 문항 유형으로 골라 본다.
export function QuestionBank({ unit, questions }: { unit: Unit; questions: Question[] }) {
  const [code, setCode] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const shown = questions
    .map((question, index) => ({ question, number: index + 1 }))
    .filter(({ question }) => (!code || question.standardCode === code) && (type === "all" || question.type === type));
  const standards = [{ code: "", text: "" }, ...unit.standards];

  return (
    <div className={cn(PAGE, "grid gap-x-9 gap-y-7 pt-6 pb-10 lg:grid-cols-[250px_1fr]")}>
      <section>
        <h2 className="mb-2 text-base font-extrabold">성취기준</h2>
        <div className="grid gap-1.5">
          {standards.map((standard) => (
            <button
              key={standard.code}
              type="button"
              aria-pressed={code === standard.code}
              onClick={() => setCode(standard.code)}
              className={cn(pickClass(code === standard.code), "px-3 py-2.5 text-left")}
            >
              <span className="flex justify-between gap-2">
                <b>{standard.code || "전체"}</b>
                <span className="font-normal text-stu-sub">
                  {standard.code
                    ? questions.filter((question) => question.standardCode === standard.code).length
                    : questions.length}
                  문항
                </span>
              </span>
              {standard.text ? (
                <span className="mt-0.5 block text-[12.5px] leading-normal font-normal text-stu-sub">{standard.text}</span>
              ) : null}
            </button>
          ))}
        </div>
      </section>
      <section className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold">
            문항 은행 <span className="text-[12.5px] font-normal text-stu-sub">{shown.length}문항</span>
          </h2>
          <Segment label="문항 유형" options={TYPE_TABS} value={type} onChange={setType} />
        </div>
        <ol>
          {shown.map(({ question, number }) => (
            <li key={question.id} className="border-t border-stu-line py-3.5">
              <QuestionMeta question={question} number={number} />
              <QuestionPreview question={question} />
            </li>
          ))}
        </ol>
        {shown.length === 0 ? (
          <p className="border-t border-stu-line py-8 text-center text-sm text-stu-sub">조건에 맞는 문항이 없어요.</p>
        ) : null}
      </section>
    </div>
  );
}
