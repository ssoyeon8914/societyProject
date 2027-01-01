"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { checkTeacherCode, setTeacherUnlocked, useTeacherUnlocked } from "@/lib/teacher-access";

// 교사 화면 문: 입장 코드를 맞히기 전에는 내용 대신 코드 입력 화면을 보여 준다.
export function TeacherGate({ children }: { children: ReactNode }) {
  const unlocked = useTeacherUnlocked();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  if (unlocked) return children;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!code.trim() || checking) return;
    setChecking(true);
    const ok = await checkTeacherCode(code);
    setChecking(false);
    if (ok) {
      setTeacherUnlocked(true);
      return;
    }
    setError("입장 코드가 맞지 않아요.");
    setCode("");
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
      <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <span className="mb-3 grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground">
          <LockKeyhole className="size-5" />
        </span>
        <h1 className="text-xl font-semibold">선생님 화면</h1>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          평가지·정답지·문항 은행은 선생님만 볼 수 있어요. 입장 코드를 입력해 주세요.
        </p>
        <Input
          type="password"
          autoComplete="off"
          autoFocus
          aria-label="입장 코드"
          placeholder="입장 코드"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError("");
          }}
          className="mt-4 h-11"
        />
        {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
        <Button type="submit" size="lg" className="mt-4 w-full" disabled={!code.trim() || checking}>
          들어가기
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          브라우저를 닫으면 다시 잠겨요.
        </p>
      </form>
      <Link href="/" className="mt-4 text-center text-sm text-muted-foreground hover:text-foreground">
        ← 학생 화면으로
      </Link>
    </main>
  );
}

export function TeacherExitButton() {
  return (
    <Link
      href="/"
      onClick={() => setTeacherUnlocked(false)}
      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      나가기
    </Link>
  );
}
