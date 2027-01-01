"use client";

import Link from "next/link";
import { useState } from "react";
import { Printer } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MIXED_PAPER_COUNT } from "@/lib/builder";
import { quickPaperHref } from "@/lib/routes";
import type { Unit } from "@/lib/types";
import { cn } from "@/lib/utils";

// 학년 화면에서 단원 여러 개를 골라 통합 평가지를 바로 만든다.
export function MixedPaperPicker({ units }: { units: Unit[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const picked = units.filter((unit) => selected.includes(unit.id));
  const ready = picked.length >= 2;

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function selectSemester(semester: 1 | 2) {
    setSelected(units.filter((unit) => unit.semester === semester).map((unit) => unit.id));
  }

  const semesters = ([1, 2] as const).filter((semester) =>
    units.some((unit) => unit.semester === semester),
  );

  return (
    <section className="mb-10 rounded-xl border bg-muted/40 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">여러 단원 통합 평가지</h2>
          <p className="text-xs text-muted-foreground">
            두 단원 이상 고르면 단원마다 고르게 나눠 {MIXED_PAPER_COUNT}문항을
            뽑습니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 text-xs">
          {semesters.map((semester) => (
            <button
              key={semester}
              type="button"
              onClick={() => selectSemester(semester)}
              className="rounded-md border bg-background px-2 py-1 hover:bg-muted"
            >
              {semester}학기 전체
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelected([])}
            className="rounded-md border bg-background px-2 py-1 hover:bg-muted"
          >
            선택 해제
          </button>
        </div>
      </div>
      <div className="grid gap-1 text-sm sm:grid-cols-2">
        {units.map((unit) => (
          <label key={unit.id} className="flex cursor-pointer items-center gap-2 py-0.5">
            <input
              type="checkbox"
              checked={selected.includes(unit.id)}
              onChange={() => toggle(unit.id)}
              className="size-4 accent-primary"
            />
            <span className="text-muted-foreground">
              {unit.semester}학기 {unit.number}.
            </span>
            {unit.title}
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        {ready ? (
          <Link
            href={quickPaperHref(
              picked.map((unit) => unit.id),
              "1",
            )}
            className={buttonVariants()}
          >
            <Printer data-icon="inline-start" />
            통합 평가지({MIXED_PAPER_COUNT}문항)
          </Link>
        ) : (
          <span className={cn(buttonVariants(), "pointer-events-none opacity-50")}>
            <Printer data-icon="inline-start" />
            통합 평가지({MIXED_PAPER_COUNT}문항)
          </span>
        )}
        <span className="text-xs text-muted-foreground">
          {picked.length}개 단원 선택
        </span>
      </div>
    </section>
  );
}
