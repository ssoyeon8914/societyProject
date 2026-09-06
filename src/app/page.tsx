import Link from "next/link";
import { ArrowRight, BookMarked, Printer, Sparkles } from "lucide-react";
import { GRADE_BLURBS, GRADES, getUnitsByGrade } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { gradeTone } from "@/lib/builder";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-5">
            <Badge variant="secondary">교사·학부모 단원평가 준비</Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              학년을 고르고, 단원을 고르면
              <br className="hidden sm:block" />
              단원평가가 바로 준비됩니다.
            </h1>
            <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              2022 개정 교육과정 초등 사회 3~6학년 22개 단원의 성취기준에 맞춰
              문항 은행을 모아 두었습니다. 문항을 고르거나 자동으로 섞어
              평가지와 정답지를 만들고, 학생 연습 풀이까지 한곳에서 준비하세요.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/grade/3"
                className={buttonVariants({ size: "lg" })}
              >
                3학년부터 시작
                <ArrowRight data-icon="inline-end" />
              </Link>
              <Link
                href="/saved"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                저장한 평가지
              </Link>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <li className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-950">
              <Sparkles className="mb-2 size-4" />
              성취기준을 빠짐없이 점검하며 출제합니다.
            </li>
            <li className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-950">
              <Printer className="mb-2 size-4" />
              학생용 평가지와 교사용 정답지를 바로 인쇄합니다.
            </li>
            <li className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-950">
              <BookMarked className="mb-2 size-4" />
              같은 문항으로 연습 풀이 모드도 열 수 있습니다.
            </li>
          </ul>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">학년 선택</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {GRADES.map((grade) => {
            const units = getUnitsByGrade(grade);
            const questionCount = QUESTIONS.filter((question) =>
              units.some((unit) => unit.id === question.unitId),
            ).length;
            return (
              <Link key={grade} href={`/grade/${grade}`} className="group">
                <Card className="h-full transition-shadow group-hover:shadow-md">
                  <CardHeader>
                    <div
                      className={cn(
                        "mb-2 inline-flex w-fit rounded-full bg-gradient-to-r px-3 py-1 text-xs font-medium text-white",
                        gradeTone(grade),
                      )}
                    >
                      초등 {grade}학년
                    </div>
                    <CardTitle className="text-xl">{grade}학년 사회</CardTitle>
                    <CardDescription className="text-sm leading-6">
                      {GRADE_BLURBS[grade]}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    단원 {units.length}개 · 문항 {questionCount}개
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
