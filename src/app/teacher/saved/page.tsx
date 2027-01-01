"use client";

import Link from "next/link";
import { getUnit } from "@/data/curriculum";
import { buttonVariants } from "@/components/ui/button";
import { deletePaper, usePapers } from "@/lib/papers";
import { paperHref, prepareHref, TEACHER_HOME } from "@/lib/routes";

export default function SavedPapersPage() {
  const papers = usePapers();

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">저장한 평가지</h1>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">
        평가지는 이 브라우저의 저장 공간에만 남습니다. 다른 기기와는 공유되지
        않습니다.
      </p>
      {papers.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed p-10 text-center">
          <p className="text-sm text-muted-foreground">
            아직 저장한 평가지가 없습니다. 학년과 단원을 고른 뒤 문항을 구성해
            보세요.
          </p>
          <Link href={TEACHER_HOME} className={`${buttonVariants()} mt-4 inline-flex`}>
            단원 고르러 가기
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3">
          {papers.map((paper) => {
            const unit = getUnit(paper.unitId);
            return (
              <li
                key={paper.id}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{paper.meta.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {unit
                      ? `${unit.grade}학년 ${unit.number}단원 ${unit.title}`
                      : paper.unitId}{" "}
                    · {paper.questionIds.length}문항 ·{" "}
                    {new Date(paper.updatedAt).toLocaleString("ko-KR")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={paperHref(paper.id)}
                    className={buttonVariants({ size: "sm" })}
                  >
                    평가지
                  </Link>
                  <Link
                    href={paperHref(paper.id, "key")}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    정답지
                  </Link>
                  <Link
                    href={prepareHref(paper.unitId, paper.id)}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    고치기
                  </Link>
                  <button
                    type="button"
                    className={buttonVariants({ variant: "ghost", size: "sm" })}
                    onClick={() => {
                      if (window.confirm(`「${paper.meta.title}」 평가지를 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`)) {
                        deletePaper(paper.id);
                      }
                    }}
                  >
                    삭제
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
