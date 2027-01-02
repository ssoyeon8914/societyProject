import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { btnClass, INPUT } from "@/components/learn/ui";
import { UnitArt } from "@/components/learn/unit-art";
import { getUnit } from "@/data/curriculum";
import { paperHref, prepareHref } from "@/lib/routes";
import type { SavedPaper } from "@/lib/types";
import { cn } from "@/lib/utils";

// 선생님 화면 공통 부품. 색·모서리는 학생 화면과 같은 globals.css의 .stu 규칙을 따른다.

export const PAGE = "mx-auto w-full max-w-[1100px] px-4 lg:px-7";

// 학생 화면보다 촘촘한 단추와 입력 칸(PC 기준 높이 36·38px)
export function tBtn(kind: "primary" | "secondary" = "primary", className?: string) {
  return cn(btnClass(kind), "min-h-10 w-auto px-3.5 text-[13.5px] whitespace-nowrap md:min-h-9", className);
}

export const PLAIN_BTN = "min-h-10 px-2 text-[13.5px] font-bold whitespace-nowrap text-stu-sub hover:text-stu-ink md:min-h-9";

export const TEXT_LINK = "inline-flex items-center gap-0.5 text-[13px] font-bold whitespace-nowrap text-stu-pri hover:underline";

export const T_INPUT = cn(INPUT, "font-normal md:min-h-9.5 md:text-sm");

const segWrap = "flex rounded-[10px] bg-[#eef1f5] p-[3px]";

export function segItem(active: boolean) {
  return cn(
    "flex min-h-9 flex-1 items-center justify-center rounded-lg px-3 text-[13px] whitespace-nowrap md:min-h-7.5",
    active ? "bg-stu-surf font-bold shadow-xs" : "text-stu-sub hover:text-stu-ink",
  );
}

// 여럿 중 하나를 고르는 탭
export function Segment<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn(segWrap, className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={segItem(option.value === value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

// 다른 주소로 가는 탭
export function LinkSegment({
  label,
  items,
  className,
}: {
  label: string;
  items: { href: string; label: string; active: boolean }[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn(segWrap, className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={segItem(item.active)}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function CheckMark({ on, className }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-5 shrink-0 place-items-center rounded-[5px] border-[1.5px]",
        on ? "border-stu-ink bg-stu-ink text-white" : "border-[#8d97a6] bg-stu-surf",
        className,
      )}
    >
      {on ? <Check className="size-3.5" strokeWidth={3} /> : null}
    </span>
  );
}

export function Field({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn("grid gap-1 text-[12.5px] font-bold", className)}>
      {label}
      {children}
    </label>
  );
}

// 저장한 평가지 한 줄. compact면 휴대폰에서 단추를 빼고 이름만 보여 준다.
export function PaperRow({
  paper,
  compact = false,
  onDelete,
}: {
  paper: SavedPaper;
  compact?: boolean;
  onDelete?: () => void;
}) {
  const unit = getUnit(paper.unitId);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-stu-line py-3 last:border-b">
      <UnitArt unitId={paper.unitId} className="size-10 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <Link href={paperHref(paper.id)} className="text-sm font-bold hover:underline">
          {paper.meta.title}
        </Link>
        <p className="text-[12.5px] text-stu-sub">
          {unit ? `${unit.grade}학년 ${unit.number}단원` : paper.unitId} · {paper.questionIds.length}문항 ·{" "}
          {new Date(paper.updatedAt).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>
      <div className={cn("items-center gap-2", compact ? "hidden sm:flex" : "flex max-sm:w-full")}>
        <Link href={paperHref(paper.id)} className={tBtn("secondary")}>
          평가지
        </Link>
        <Link href={paperHref(paper.id, "key")} className={tBtn("secondary")}>
          정답지
        </Link>
        <Link href={prepareHref(paper.unitId, paper.id)} className={cn(PLAIN_BTN, "inline-flex items-center")}>
          고치기
        </Link>
        {onDelete ? (
          <button type="button" onClick={onDelete} className={cn(PLAIN_BTN, "text-stu-rev hover:text-stu-rev")}>
            삭제
          </button>
        ) : null}
      </div>
    </li>
  );
}
