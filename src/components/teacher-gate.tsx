"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import { btnClass, INPUT } from "@/components/learn/ui";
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
    <main className="mx-auto flex w-full max-w-[392px] flex-1 flex-col justify-center px-4 py-16">
      <form onSubmit={submit}>
        <span className="mb-3 grid size-11 place-items-center rounded-full bg-[#eef1f5]">
          <LockKeyhole className="size-5" />
        </span>
        <h1 className="text-[23px] leading-snug font-extrabold">선생님 화면</h1>
        <p className="mt-0.5 mb-4 text-sm text-stu-sub">평가지·정답지·문항 은행은 선생님만 볼 수 있어요.</p>
        <label className="grid gap-1 text-[12.5px] font-bold">
          입장 코드
          <input
            type="password"
            autoComplete="off"
            autoFocus
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setError("");
            }}
            className={INPUT}
          />
        </label>
        {error ? <p role="alert" className="mt-2 text-sm text-stu-rev">{error}</p> : null}
        <button type="submit" className={`${btnClass()} mt-3.5`} disabled={!code.trim() || checking}>
          들어가기
        </button>
        <p className="mt-2.5 text-[12.5px] text-stu-sub">브라우저를 닫으면 다시 잠겨요.</p>
      </form>
    </main>
  );
}
