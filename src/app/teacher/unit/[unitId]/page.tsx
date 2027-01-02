import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Printer } from "lucide-react";
import { UnitArt } from "@/components/learn/unit-art";
import { QuestionBank } from "@/components/question-bank";
import { tBtn, TEXT_LINK } from "@/components/teacher-ui";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import { unitStyle } from "@/data/unit-theme";
import { quickPaperCount } from "@/lib/builder";
import { learnHref, quickPaperHref, teacherGradeHref, teacherUnitHref } from "@/lib/routes";
import { cn } from "@/lib/utils";

export default async function UnitPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  const unit = getUnit(unitId);
  if (!unit) notFound();
  const questions = getQuestionsByUnit(unit.id);

  return (
    <main>
      <div className="unit-tint" style={unitStyle(unit)}>
        <div className="mx-auto flex max-w-[1100px] flex-col-reverse md:flex-row">
          <div className="min-w-0 flex-1 px-4 pt-3.5 pb-4 md:py-5.5 lg:pl-7">
            <p className="text-[13px] text-stu-sub">
              <Link href={teacherGradeHref(unit.grade)} className="hover:text-stu-ink hover:underline">
                {unit.grade}학년 {unit.semester}학기
              </Link>{" "}
              · {unit.domain}
            </p>
            <h1 className="text-xl leading-snug font-extrabold md:text-[23px]">
              {unit.number}. {unit.title}
            </h1>
            <p className="text-sm text-stu-sub">{unit.summary}</p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <Link href={quickPaperHref(unit.id, "1")} className={tBtn()}>
                <Printer className="size-4" />
                바로 평가지 {quickPaperCount(questions.length)}문항
              </Link>
              <Link href={teacherUnitHref(unit.id, "prepare")} className={tBtn("secondary")}>
                문항 골라 만들기
              </Link>
              {/* 학생 연습은 학생 화면(스테이지·단원 평가)에서 한다. 선생님은 여기서 미리 본다. */}
              <Link href={learnHref(unit.id)} className={cn(TEXT_LINK, "min-h-9 md:ml-2")}>
                학생 화면 미리 보기
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
          </div>
          <UnitArt
            unitId={unit.id}
            className="h-24 shrink-0 md:h-auto md:min-h-44 md:w-64 md:[clip-path:polygon(16%_0,100%_0,100%_100%,0_100%)] lg:w-82 min-[1101px]:[clip-path:polygon(16%_0,100%_0,84%_100%,0_100%)]"
          />
        </div>
      </div>
      <QuestionBank unit={unit} questions={questions} />
    </main>
  );
}
