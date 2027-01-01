import Link from "next/link";
import { BookOpenCheck, FolderOpen, Sprout } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="no-print border-b border-border/80 bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <BookOpenCheck className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight">
              초등 사회 단원평가 준비실
            </span>
            <span className="block text-xs text-muted-foreground">
              2022 개정 교육과정 · 3~6학년
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/me"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Sprout className="size-4" />
            나의 성장
          </Link>
          <Link
            href="/saved"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FolderOpen className="size-4" />
            저장한 평가지
          </Link>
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
