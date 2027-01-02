import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UnitArt } from "@/components/learn/unit-art";
import { PaperBuilder } from "@/components/paper-builder";
import { PAGE } from "@/components/teacher-ui";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import { teacherUnitHref } from "@/lib/routes";
import { cn } from "@/lib/utils";

export default async function PreparePage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  const unit = getUnit(unitId);
  if (!unit) notFound();
  const questions = getQuestionsByUnit(unit.id);

  return (
    <main className="w-full pt-6">
      <div className={cn(PAGE, "flex items-center gap-3")}>
        <UnitArt unitId={unit.id} className="size-10 shrink-0 rounded-lg" />
        <div>
          <h1 className="text-xl leading-snug font-extrabold md:text-[23px]">평가지 만들기</h1>
          <Link href={teacherUnitHref(unit.id)} className="text-[12.5px] text-stu-sub hover:text-stu-ink hover:underline">
            {unit.grade}학년 {unit.number}단원 {unit.title}
          </Link>
        </div>
      </div>
      <Suspense fallback={<p className={cn(PAGE, "py-6 text-sm text-stu-sub")}>불러오는 중입니다.</p>}>
        <PaperBuilder unit={unit} questions={questions} />
      </Suspense>
    </main>
  );
}
