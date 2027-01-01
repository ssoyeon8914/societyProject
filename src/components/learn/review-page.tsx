"use client";

import { useProgress } from "@/lib/progress";
import { ReviewCard } from "./growth-page";
import { StudentShell } from "./student-shell";

// 오답 노트 탭: 모든 단원의 다시 볼 문제를 단원별로 모아 다시 푼다.
export function ReviewPage() {
  const progress = useProgress();
  return (
    <StudentShell>
      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-4 px-4 py-5">
        <ReviewCard progress={progress} />
      </main>
    </StudentShell>
  );
}
