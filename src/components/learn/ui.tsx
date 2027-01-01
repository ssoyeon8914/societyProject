import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { X } from "lucide-react";
import { MASTERED_PERCENT } from "@/lib/progress";
import { cn } from "@/lib/utils";

// 학생 화면 공통 부품. 색·모서리는 globals.css의 .stu 규칙을 따른다.

export function StuHeader({
  backHref,
  title,
  subtitle,
  right,
  children,
}: {
  backHref: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-stu-line bg-stu-surf">
      <div className="mx-auto flex w-full max-w-[1200px] items-center gap-3 px-4 py-3 lg:px-7">
        <Link
          href={backHref}
          aria-label="닫기"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-stu-bg text-stu-sub hover:text-stu-ink"
        >
          <X className="size-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] leading-tight font-bold">{title}</p>
          {subtitle ? <p className="truncate text-xs text-stu-sub">{subtitle}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </header>
  );
}

export function Chip({
  tone = "pri",
  className,
  children,
}: {
  tone?: "pri" | "ok" | "rev" | "gray";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap",
        tone === "pri" && "bg-stu-pri-50 text-stu-pri",
        tone === "ok" && "bg-stu-ok-50 text-stu-ok",
        tone === "rev" && "bg-stu-rev-50 text-stu-rev",
        tone === "gray" && "bg-[#f1f3f7] text-stu-sub",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 overflow-hidden rounded-full bg-stu-pri-100", className)}
    >
      <div className="h-full rounded-full bg-stu-pri transition-[width]" style={{ width: `${value}%` }} />
    </div>
  );
}

// 숙달도 막대: 70% 이상은 초록, 미만은 주황, 기록이 없으면 빈 막대.
export function MasteryRow({ label, value }: { label: string; value: number | null }) {
  const mastered = value !== null && value >= MASTERED_PERCENT;
  return (
    <div className="flex items-center gap-2.5 text-[13px]">
      <span className="w-32 shrink-0 truncate text-stu-sub">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eef1f6]">
        <div
          className={cn("h-full rounded-full", mastered ? "bg-stu-ok" : "bg-stu-rev")}
          style={{ width: `${value ?? 0}%` }}
        />
      </div>
      <span className="w-10 shrink-0 text-right font-extrabold">
        {value === null ? "-" : `${value}%`}
      </span>
    </div>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-(--stu-r) border border-stu-line bg-stu-surf p-4 shadow-[0_2px_0_var(--stu-line)]",
        className,
      )}
      {...props}
    />
  );
}

const btnBase =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-(--stu-r) px-4 text-base font-extrabold transition-colors disabled:cursor-not-allowed";

export function btnClass(kind: "primary" | "secondary" = "primary") {
  return cn(
    btnBase,
    kind === "primary"
      ? "bg-stu-pri text-white shadow-(--stu-lift) hover:bg-stu-pri-d disabled:bg-[#cbd2de] disabled:shadow-none"
      : "border-[1.5px] border-stu-line bg-stu-surf font-bold text-stu-pri hover:bg-stu-pri-50",
  );
}

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span className={cn("tracking-[2px]", className)} aria-label={`별 ${count}개`}>
      <span className="text-stu-star">{"★".repeat(count)}</span>
      <span className="text-[#cbd2de]">{"★".repeat(3 - count)}</span>
    </span>
  );
}

// 안내 캐릭터: 주색 얼굴 하나만 쓴다. lg는 나의 성장 화면용.
export function Buddy({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  const lg = size === "lg";
  return (
    <span
      aria-hidden
      className={cn(
        "relative block shrink-0 rounded-full bg-stu-pri",
        lg ? "size-16" : "size-9",
        className,
      )}
    >
      <span
        className={cn(
          "absolute rounded-t-md rounded-b-sm bg-stu-star",
          lg ? "top-[-9px] left-[14px] h-3 w-9" : "top-[-6px] left-[7px] h-2 w-[22px]",
        )}
      />
      <span
        className={cn("absolute rounded-full bg-white", lg ? "top-6 left-[17px] size-2" : "top-[13px] left-[9px] size-1.5")}
      />
      <span
        className={cn("absolute rounded-full bg-white", lg ? "top-6 right-[17px] size-2" : "top-[13px] right-[9px] size-1.5")}
      />
      <span
        className={cn(
          "absolute rounded-b-full border-b-[2.5px] border-white",
          lg ? "top-[38px] left-[22px] h-2 w-5" : "top-[21px] left-[12px] h-1.5 w-3",
        )}
      />
    </span>
  );
}

// 문제 수만큼 칸을 나눈 진행 막대: 한 번에 맞힘 초록, 힌트 보고 맞힘 파랑, 다시 볼 문제 주황, 지금 문제는 진하게.
export function StepBar({
  results,
  current,
}: {
  results: ("first" | "hint" | "miss" | null)[];
  current: number;
}) {
  const done = results.filter(Boolean).length;
  return (
    <div
      role="progressbar"
      aria-valuenow={done}
      aria-valuemin={0}
      aria-valuemax={results.length}
      aria-label={`${results.length}문제 중 ${done}문제 풀었어요`}
      className="flex gap-1"
    >
      {results.map((result, index) => (
        <span
          key={index}
          className={cn(
            "h-2 flex-1 rounded-full",
            result === "first" && "bg-stu-ok",
            result === "hint" && "bg-stu-pri",
            result === "miss" && "bg-stu-rev",
            !result && index === current && "bg-stu-ink",
            !result && index !== current && "bg-stu-pri-100",
          )}
        />
      ))}
    </div>
  );
}
