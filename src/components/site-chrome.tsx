"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGE } from "@/components/teacher-ui";
import { TEACHER_HOME } from "@/lib/routes";
import { setTeacherUnlocked, useTeacherUnlocked } from "@/lib/teacher-access";
import { cn } from "@/lib/utils";

const SAVED = "/teacher/saved";

// 교사 화면 머리말. 학생 화면은 각자 자기 머리말을 쓴다. 입장 코드를 넣기 전에는 메뉴를 숨긴다.
export function SiteHeader() {
  const unlocked = useTeacherUnlocked();
  const onSaved = usePathname().startsWith(SAVED);
  return (
    <header className="no-print border-b border-stu-line bg-stu-surf">
      <div className={cn(PAGE, "flex h-14 items-center gap-3 whitespace-nowrap md:gap-5")}>
        <Link href={TEACHER_HOME} className="flex items-center gap-1.5 text-base font-extrabold">
          사회 탐험
          <span className="rounded-[5px] bg-stu-ink px-1.5 py-0.5 text-xs font-bold text-white">선생님</span>
        </Link>
        {unlocked ? (
          <nav className="flex h-full" aria-label="선생님 메뉴">
            <Tab href={TEACHER_HOME} active={!onSaved}>
              단원
            </Tab>
            <Tab href={SAVED} active={onSaved}>
              저장<span className="max-sm:sr-only">한 평가지</span>
            </Tab>
          </nav>
        ) : null}
        <div className="ml-auto flex items-center gap-4 text-[13.5px] text-stu-sub">
          <Link href="/" className={cn("py-2 hover:text-stu-ink", unlocked && "max-sm:hidden")}>
            학생 화면{unlocked ? "" : "으로"}
          </Link>
          {unlocked ? (
            <Link href="/" onClick={() => setTeacherUnlocked(false)} className="py-2 hover:text-stu-ink">
              나가기
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center px-2 text-sm md:px-3",
        active ? "font-bold shadow-[inset_0_-2px_var(--stu-ink)]" : "text-stu-sub hover:text-stu-ink",
      )}
    >
      {children}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-stu-line">
      <p className={cn(PAGE, "py-5 text-xs leading-relaxed text-stu-sub")}>
        문항은 교육부 고시 제2022-33호 사회과 성취기준을 바탕으로 새로 만든 학습용 자료입니다. 특정 검정 교과서
        본문을 옮기지 않았으며, 수업·평가 준비에 참고용으로 활용해 주세요.
      </p>
    </footer>
  );
}
