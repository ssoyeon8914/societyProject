import Link from "next/link";
import { ArrowRight, BookMarked, ClipboardList, Printer, Sparkles, Sprout } from "lucide-react";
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
      <h1 className="mb-4 text-2xl font-semibold tracking-tight sm:text-3xl">
        누구로 시작할까요?
      </h1>
      {/* 학생과 선생님의 진입로를 나눈다. 학생은 교사 화면을 거치지 않고 공부방으로 간다. */}
      <section className="grid gap-4 md:grid-cols-2">
        <Link
          href="/study"
          className="group flex flex-col gap-4 rounded-3xl border-2 border-[#dce6ff] bg-[#eef3ff] p-6 text-[#1f2937] transition-colors hover:border-[#2f6fed] sm:p-8"
        >
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#2f6fed]">
            <Sprout className="size-3.5" />
            학생용
          </span>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">공부하러 가기</h2>
            <p className="mt-2 text-sm leading-7 text-[#4b5563]">
              단원을 골라 캐릭터와 함께 문제를 풀고, 별과 배지를 모아요. 틀린 문제는
              오답 노트에서 다시 풀 수 있어요.
            </p>
          </div>
          <span className="mt-auto inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#2f6fed] text-base font-bold text-white shadow-[0_3px_0_#1e4fc2] group-hover:bg-[#1e4fc2] sm:w-fit sm:px-6">
            학생 공부방 들어가기
            <ArrowRight className="size-4" />
          </span>
        </Link>

        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 sm:p-8">
          <Badge variant="secondary" className="w-fit">
            <ClipboardList data-icon="inline-start" />
            선생님용
          </Badge>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">단원평가 준비하기</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              2022 개정 교육과정 3~6학년 22개 단원의 문항 은행에서 평가지와 정답지를
              만들고 바로 인쇄합니다.
            </p>
          </div>
          <ul className="grid gap-1.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Sparkles className="size-4 text-emerald-700" />
              성취기준을 빠짐없이 점검하며 출제
            </li>
            <li className="flex items-center gap-2">
              <Printer className="size-4 text-amber-700" />
              학생용 평가지와 교사용 정답지 인쇄
            </li>
            <li className="flex items-center gap-2">
              <BookMarked className="size-4 text-sky-700" />
              여러 단원 통합 평가지, 문항 직접 추가
            </li>
          </ul>
          <div className="mt-auto flex flex-wrap gap-2">
            <Link href="#teacher-grades" className={buttonVariants({ size: "lg" })}>
              학년 고르기
              <ArrowRight data-icon="inline-end" />
            </Link>
            <Link href="/saved" className={buttonVariants({ variant: "outline", size: "lg" })}>
              저장한 평가지
            </Link>
          </div>
        </div>
      </section>

      <section id="teacher-grades" className="mt-10 scroll-mt-6">
        <h2 className="mb-4 text-lg font-semibold">선생님 · 학년 선택</h2>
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
