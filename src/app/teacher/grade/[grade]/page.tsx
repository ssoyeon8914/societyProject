import { notFound } from "next/navigation";
import { GradeUnits } from "@/components/grade-units";
import { LinkSegment, PAGE } from "@/components/teacher-ui";
import { GRADES, getUnitsByGrade, isGrade } from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import { teacherGradeHref } from "@/lib/routes";
import type { Grade } from "@/lib/types";

export function generateStaticParams() {
  return GRADES.map((grade) => ({ grade: String(grade) }));
}

export default async function GradePage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade: gradeParam } = await params;
  if (!isGrade(gradeParam)) notFound();
  const grade = Number(gradeParam) as Grade;
  const units = getUnitsByGrade(grade);
  const counts = Object.fromEntries(units.map((unit) => [unit.id, getQuestionsByUnit(unit.id).length]));

  return (
    <main className="w-full pt-6">
      <div className={PAGE}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl leading-snug font-extrabold md:text-[23px]">{grade}학년</h1>
          <LinkSegment
            label="학년"
            className="md:w-64"
            items={GRADES.map((item) => ({
              href: teacherGradeHref(item),
              label: `${item}학년`,
              active: item === grade,
            }))}
          />
        </div>
        <p className="mt-1 text-sm text-stu-sub">
          단원을 누르면 성취기준과 문항을 볼 수 있어요. 왼쪽 칸을 두 개 이상 고르면 통합 평가지를 만들 수 있어요.
        </p>
      </div>
      <GradeUnits units={units} counts={counts} />
    </main>
  );
}
