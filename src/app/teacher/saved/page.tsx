"use client";

import Link from "next/link";
import { PaperRow, tBtn } from "@/components/teacher-ui";
import { deletePaper, usePapers } from "@/lib/papers";
import { TEACHER_HOME } from "@/lib/routes";

export default function SavedPapersPage() {
  const papers = usePapers();

  return (
    <main className="mx-auto w-full max-w-[900px] px-4 pt-6 pb-10">
      <h1 className="text-xl leading-snug font-extrabold md:text-[23px]">저장한 평가지</h1>
      <p className="mt-0.5 mb-3.5 text-sm text-stu-sub">이 브라우저에만 저장돼요. 다른 기기에서는 보이지 않아요.</p>
      {papers.length === 0 ? (
        <div className="flex flex-col items-center gap-3 border-t border-stu-line py-12 text-center">
          <p className="text-sm text-stu-sub">아직 저장한 평가지가 없어요. 단원을 고른 뒤 문항을 골라 만들어 보세요.</p>
          <Link href={TEACHER_HOME} className={tBtn()}>
            단원 고르러 가기
          </Link>
        </div>
      ) : (
        <ul>
          {papers.map((paper) => (
            <PaperRow
              key={paper.id}
              paper={paper}
              onDelete={() => {
                if (window.confirm(`「${paper.meta.title}」 평가지를 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`)) {
                  deletePaper(paper.id);
                }
              }}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
