import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import {
  GRADE_BLURBS,
  GRADES,
  getUnitsByGrade,
  isGrade,
} from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import { MixedPaperPicker } from "@/components/mixed-paper-picker";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { domainTone, gradeTone } from "@/lib/builder";
import { cn } from "@/lib/utils";
import type { Grade } from "@/lib/types";
import { TEACHER_HOME, teacherUnitHref } from "@/lib/routes";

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
  const first = units.filter((unit) => unit.semester === 1);
  const second = units.filter((unit) => unit.semester === 2);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <nav className="mb-6 flex items-center gap-1 text-sm text-muted-foreground">
        <Link href={TEACHER_HOME} className="hover:text-foreground">
          홈
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">{grade}학년</span>
      </nav>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div
            className={cn(
              "mb-3 inline-flex rounded-full bg-gradient-to-r px-3 py-1 text-xs font-medium text-white",
              gradeTone(grade),
            )}
          >
            초등 {grade}학년 사회
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">{grade}학년 단원</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            {GRADE_BLURBS[grade]} 단원을 누르면 성취기준과 문항 은행을 보고
            평가지를 구성할 수 있습니다.
          </p>
        </div>
      </div>

      <MixedPaperPicker units={units} />
      <SemesterBlock grade={grade} semester={1} units={first} />
      <SemesterBlock grade={grade} semester={2} units={second} />
    </main>
  );
}

function SemesterBlock({
  grade,
  semester,
  units,
}: {
  grade: Grade;
  semester: 1 | 2;
  units: ReturnType<typeof getUnitsByGrade>;
}) {
  return (
    <section className="mb-10">
      <h2 className="mb-4 text-lg font-semibold">
        {grade}학년 {semester}학기
      </h2>
      {units.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          이 학기에 해당하는 단원이 없습니다.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {units.map((unit) => {
            const count = getQuestionsByUnit(unit.id).length;
            return (
              <Link key={unit.id} href={teacherUnitHref(unit.id)} className="group">
                <Card className="h-full transition-shadow group-hover:shadow-md">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{unit.number}단원</Badge>
                      <Badge
                        variant="outline"
                        className={cn("border", domainTone(unit.domain))}
                      >
                        {unit.domain}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg">{unit.title}</CardTitle>
                    <CardDescription className="leading-6">
                      {unit.summary}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    성취기준 {unit.standards.length}개 · 문항 {count}개
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
