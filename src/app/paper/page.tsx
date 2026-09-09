import { Suspense } from "react";
import { PaperView } from "@/components/paper-view";

export default function PaperPreviewPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-16 text-sm text-muted-foreground">
          평가지를 불러오는 중입니다.
        </main>
      }
    >
      <PaperView showAnswers={false} />
    </Suspense>
  );
}
