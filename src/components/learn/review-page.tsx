"use client";

import { useProgress } from "@/lib/progress";
import { ReviewList } from "./growth-page";
import { StudentShell } from "./student-shell";

// 오답 노트 탭: 모든 단원의 다시 볼 문제를 단원별로 모아 다시 푼다.
export function ReviewPage() {
  const progress = useProgress();
  return (
    <StudentShell>
      <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col px-4 pt-1 pb-5 lg:px-7">
        <ReviewList progress={progress} />
      </main>
    </StudentShell>
  );
}
