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
    <header className="unit-tint sticky top-0 z-10 in-data-[level=hs]:border-b in-data-[level=hs]:border-stu-line">
      <div className="mx-auto flex w-full max-w-[1100px] items-center gap-2.5 px-4 pt-2.5 pb-2 lg:px-7">
        <Link
          href={backHref}
          aria-label="닫기"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-black/5 hover:bg-black/10"
        >
          <X className="size-4.5" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] leading-tight font-bold">{title}</p>
          {subtitle ? <p className="truncate text-[12.5px] text-stu-sub">{subtitle}</p> : null}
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
        tone === "gray" && "bg-stu-bg text-stu-sub",
        className,
      )}
    >
      {children}
    </span>
  );
}

// 숙달도 막대: 70% 이상은 초록, 미만은 주황, 기록이 없으면 빈 막대.
export function MasteryRow({ label, value }: { label: string; value: number | null }) {
  const mastered = value !== null && value >= MASTERED_PERCENT;
  return (
    <div className="flex items-center gap-2.5 text-[13px]">
      <span className="w-32 shrink-0 truncate text-stu-sub">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-stu-track">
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
        "rounded-(--stu-r) border border-stu-line-2 bg-stu-surf p-4",
        className,
      )}
      {...props}
    />
  );
}

// 설정처럼 자주 쓰지 않는 화면의 한 칸: 상자 대신 위쪽 선으로만 나눈다.
export function Row({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("border-t border-stu-line py-3.5", className)} {...props} />;
}

const btnBase =
  "flex min-h-11 w-full items-center justify-center gap-2 rounded-(--stu-rb) px-4 text-[15px] font-bold transition-colors disabled:cursor-not-allowed";

// primary(채운 파랑)는 한 화면에서 지금 할 일 하나에만 쓴다.
export function btnClass(kind: "primary" | "secondary" = "primary") {
  return cn(
    btnBase,
    kind === "primary"
      ? "bg-stu-pri text-white hover:bg-stu-pri-d disabled:bg-stu-track disabled:text-stu-sub"
      : "border-[1.5px] border-stu-pri bg-stu-surf text-stu-pri hover:bg-stu-pri-50 disabled:opacity-45 disabled:hover:bg-stu-surf",
  );
}

// 글 쓰는 칸. 글자가 16px보다 작으면 아이폰에서 화면이 확대되므로 16px로 둔다.
export const INPUT =
  "min-h-11 w-full min-w-0 rounded-(--stu-rb) border-[1.5px] border-[#aeb7c4] bg-stu-surf px-3 text-base text-stu-ink outline-none placeholder:text-stu-sub focus:border-stu-pri";

// 켜고 끄는 단추
export function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn("relative h-[25px] w-[42px] shrink-0 rounded-full transition-colors", on ? "bg-stu-pri" : "bg-[#8b93a1]")}
    >
      <span className={cn("absolute top-[3px] size-[19px] rounded-full bg-white transition-[left]", on ? "left-5" : "left-[3px]")} />
    </button>
  );
}

// 여럿 중 하나를 고르는 칸: 고른 것은 남색 테두리로 보인다.
export function pickClass(active: boolean) {
  return cn(
    "rounded-(--stu-rb) border-[1.5px] text-[13px]",
    active ? "border-stu-ink bg-stu-bg font-extrabold ring-[0.5px] ring-stu-ink" : "border-stu-line-2 bg-stu-surf font-medium hover:border-stu-pri",
  );
}

// 숙달도 숫자: 70% 이상은 초록, 미만은 주황
export function Percent({ value }: { value: number }) {
  return <b className={value >= MASTERED_PERCENT ? "text-stu-ok" : "text-stu-rev"}>{value}%</b>;
}

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span role="img" aria-label={`별 3개 중 ${count}개`} className={cn("font-bold text-stu-star-ink", className)}>
      {"★".repeat(count)}
      {"☆".repeat(3 - count)}
    </span>
  );
}

const STAR_PATH = "M12 2l3 6.6 7.2.7-5.4 4.8 1.6 7.1L12 17.5l-6.4 3.7 1.6-7.1L1.8 9.3 9 8.6z";

// 스테이지를 마쳤을 때 크게 보여 주는 별 세 개
export function BigStars({ count }: { count: number }) {
  return (
    <div role="img" aria-label={`별 3개 중 ${count}개`} className="flex items-end justify-center gap-1">
      {[0, 1, 2].map((index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          className={cn(index === 1 ? "size-23" : "size-19", index === 0 && "-rotate-8", index === 2 && "rotate-8")}
        >
          <path
            d={STAR_PATH}
            fill={index < count ? "#ffb020" : "#fff"}
            stroke={index < count ? "#c97a00" : "#c9a392"}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}

// 문제 수만큼 칸을 나눈 진행 막대: 한 번에 맞힘 초록, 힌트 보고 맞힘 연한 초록, 다시 볼 문제 주황, 지금 문제는 진하게.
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
            "h-[7px] flex-1 rounded-full",
            result === "first" && "bg-stu-ok",
            result === "hint" && "bg-stu-hint",
            result === "miss" && "bg-stu-rev",
            !result && index === current && "bg-stu-ink",
            !result && index !== current && "bg-stu-track",
          )}
        />
      ))}
    </div>
  );
}
