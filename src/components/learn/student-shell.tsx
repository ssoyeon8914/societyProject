"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Map as MapIcon, NotebookPen, Sprout } from "lucide-react";
import { resolveLevel, useProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { LevelContext } from "./level";
import { ProfileChip } from "./profile-menu";

const TABS = [
  { href: "/", label: "공부", icon: MapIcon },
  { href: "/review", label: "오답 노트", icon: NotebookPen },
  { href: "/me", label: "나의 성장", icon: Sprout },
] as const;

// 학생 화면의 큰 틀: 머리말 + 탭(휴대폰은 아래, 태블릿·PC는 머리말 안). 문제 푸는 화면에서는 쓰지 않는다.
export function StudentShell({ right, children }: { right?: ReactNode; children: ReactNode }) {
  const progress = useProgress();
  const theme = resolveLevel(progress, progress.settings.grade);
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <LevelContext value={theme}>
      <div className="stu flex min-h-dvh flex-col pb-20 md:pb-0" data-level={theme}>
        {/* 별명 창이 아래 메뉴까지 덮도록 머리말을 아래 메뉴보다 위에 둔다. */}
        <header className="sticky top-0 z-20 bg-stu-surf">
          <div className="mx-auto flex h-14 w-full max-w-[1100px] items-center gap-4 px-4 lg:px-7">
            <Link href="/" className="shrink-0 text-base font-extrabold">
              사회 탐험
            </Link>
            <nav className="hidden gap-1 md:flex" aria-label="학생 메뉴">
              {TABS.map((tab) => (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={isActive(tab.href) ? "page" : undefined}
                  className={cn(
                    "px-3 py-2 text-sm",
                    isActive(tab.href)
                      ? "font-extrabold shadow-[inset_0_-2px_var(--stu-ink)]"
                      : "font-semibold text-stu-sub hover:text-stu-ink",
                  )}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex min-w-0 items-center gap-3">
              <ProfileChip />
              {right}
            </div>
          </div>
        </header>
        {children}
        <nav
          aria-label="학생 메뉴"
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-stu-line bg-stu-surf pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-15 flex-col items-center justify-center gap-1 text-xs",
                  active ? "font-extrabold" : "font-semibold text-stu-sub",
                )}
              >
                <Icon className="size-5.5" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </LevelContext>
  );
}
