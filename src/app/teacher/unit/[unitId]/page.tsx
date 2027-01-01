import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ClipboardList, PenLine, Printer, Sparkles } from "lucide-react";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { domainTone, quickPaperCount, typeLabel } from "@/lib/builder";
import { quickPaperHref } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { QuestionPreview } from "@/components/question-preview";
import { TEACHER_HOME, teacherGradeHref, teacherUnitHref } from "@/lib/routes";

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
        <span className="text-foreground">{unit.title}</span>
      </nav>

      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {unit.grade}학년 {unit.semester}학기
            </Badge>
            <Badge variant="outline" className={cn("border", domainTone(unit.domain))}>
              {unit.domain}
            </Badge>
            <Badge variant="outline">{unit.number}단원</Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">{unit.title}</h1>
          <p className="max-w-3xl text-sm leading-7 text-muted-foreground">
            {unit.summary}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {unit.keywords.map((keyword) => (
              <Badge key={keyword} variant="outline">
                {keyword}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={quickPaperHref(unit.id, "1")}
            className={buttonVariants({ size: "lg" })}
          >
            <Printer data-icon="inline-start" />
            바로 평가지({quickPaperCount(questions.length)}문항)
          </Link>
          <Link
            href={teacherUnitHref(unit.id, "prepare")}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <ClipboardList data-icon="inline-start" />
            문항 골라 만들기
          </Link>
          <Link
            href={`/unit/${unit.id}/learn`}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <Sparkles data-icon="inline-start" />
            스테이지로 공부하기
          </Link>
          <Link
            href={teacherUnitHref(unit.id, "practice")}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <PenLine data-icon="inline-start" />
            연습 풀이
          </Link>
        </div>
      </div>

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold">성취기준</h2>
        <div className="grid gap-3">
          {unit.standards.map((standard) => {
            const count = questions.filter(
              (question) => question.standardCode === standard.code,
            ).length;
            return (
              <Card key={standard.code} size="sm">
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-mono text-primary">{standard.code}</span>
                    <Badge variant="secondary">문항 {count}개</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="leading-6 text-muted-foreground">
                  {standard.text}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">문항 은행</h2>
          <p className="text-sm text-muted-foreground">모두 {questions.length}문항</p>
        </div>
        {questions.length === 0 ? (
          <p className="rounded-xl border border-dashed p-8 text-sm text-muted-foreground">
            아직 이 단원에 등록된 문항이 없습니다.
          </p>
        ) : (
          <div className="grid gap-3">
            {questions.map((question, index) => (
              <article
                key={question.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="outline">{index + 1}번</Badge>
                  <Badge variant="outline">{typeLabel(question.type)}</Badge>
                  <Badge variant="outline">{question.difficulty}</Badge>
                  <Badge variant="secondary">{question.standardCode}</Badge>
                </div>
                <QuestionPreview question={question} />
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
