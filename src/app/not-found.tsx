import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-sm text-muted-foreground">페이지를 찾을 수 없습니다</p>
      <h1 className="mt-2 text-2xl font-semibold">
        주소가 바뀌었거나 단원이 없습니다
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        학년 목록에서 단원을 다시 골라 주세요.
      </p>
      <Link href="/" className={`${buttonVariants()} mt-6`}>
        홈으로 돌아가기
      </Link>
    </main>
  );
}
