import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import { PaperBuilder } from "@/components/paper-builder";
import { TEACHER_HOME, teacherGradeHref, teacherUnitHref } from "@/lib/routes";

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
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link href={TEACHER_HOME} className="hover:text-foreground">
          홈
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={teacherGradeHref(unit.grade)} className="hover:text-foreground">
          {unit.grade}학년
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={teacherUnitHref(unit.id)} className="hover:text-foreground">
          {unit.title}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">평가지 만들기</span>
      </nav>
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">평가지 만들기</h1>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">
          {unit.grade}학년 {unit.number}단원 「{unit.title}」 문항을 고르고,
          학교명과 시간을 적은 뒤 학생용 평가지와 정답지를 저장하세요. 이 기기의
          브라우저에만 저장됩니다.
        </p>
      </div>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">불러오는 중입니다.</p>}
      >
        <PaperBuilder unit={unit} questions={questions} />
      </Suspense>
    </main>
  );
}
