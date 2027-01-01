import Link from "next/link";
import { BookOpenCheck, FolderOpen, Sprout } from "lucide-react";
import { TeacherExitButton } from "@/components/teacher-gate";
import { TEACHER_HOME } from "@/lib/routes";

// 교사 화면 머리말. 학생 화면은 각자 자기 머리말을 쓴다.
export function SiteHeader() {
  return (
    <header className="no-print border-b border-border/80 bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href={TEACHER_HOME} className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <BookOpenCheck className="size-5" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold tracking-tight">
              초등 사회 단원평가 준비실
            </span>
            <span className="block truncate text-xs text-muted-foreground">선생님 모드 · 3~6학년</span>
          </span>
        </Link>
        <nav className="flex shrink-0 items-center gap-1 text-sm whitespace-nowrap">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef3ff] px-3 py-2 font-semibold text-[#2f6fed] hover:bg-[#dce6ff]"
          >
            <Sprout className="size-4" />
            <span className="hidden sm:inline">학생 화면</span>
            <span className="sr-only sm:hidden">학생 화면</span>
          </Link>
          <Link
            href="/teacher/saved"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FolderOpen className="size-4" />
            {/* 휴대폰에서는 아이콘만 보여 머리말이 두 줄로 꺾이지 않게 한다. */}
            <span className="hidden sm:inline">저장한 평가지</span>
            <span className="sr-only sm:hidden">저장한 평가지</span>
          </Link>
          <TeacherExitButton />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-border/70 bg-card/60">
      <div className="mx-auto max-w-6xl px-4 py-6 text-xs leading-relaxed text-muted-foreground">
        문항은 교육부 고시 제2022-33호 사회과 성취기준을 바탕으로 새로 만든 학습용
        자료입니다. 특정 검정 교과서 본문을 옮기지 않았으며, 수업·평가 준비에
        참고용으로 활용해 주세요.
      </div>
    </footer>
  );
}
