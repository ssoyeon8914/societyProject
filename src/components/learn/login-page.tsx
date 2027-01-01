"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getAccount } from "@/lib/account";
import { localRecords, login, markAsked, readMeta } from "@/lib/sync";
import { StudentShell } from "./student-shell";
import { ImportPanel } from "./sync-card";
import { btnClass, Card } from "./ui";

const INPUT =
  "min-h-11 w-full rounded-(--stu-r) border-2 border-stu-line bg-stu-surf px-3 text-base outline-none focus:border-stu-pri";

export function LoginPage() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const hangul = /[ㄱ-ㆎ가-힣]/.test(id + pw);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await login(id.trim().toLowerCase(), pw);
      const account = getAccount();
      if (account && !readMeta(account.uid).asked && localRecords().length > 0) {
        setAsking(true);
        return;
      }
      markAsked();
      router.push("/me/settings");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "로그인하지 못했어요. 다시 시도해 주세요.");
      setBusy(false);
    }
  }

  return (
    <StudentShell>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
        <Card className="flex flex-col gap-3">
          {asking ? (
            <>
              <h1 className="text-lg font-extrabold">로그인했어요</h1>
              <ImportPanel onDone={() => router.push("/me/settings")} />
            </>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-3">
              <div>
                <h1 className="text-lg font-extrabold">기록 이어 가기</h1>
                <p className="text-xs leading-5 text-stu-sub">받은 아이디로 로그인하면 여러 기기에서 기록이 이어져요.</p>
              </div>
              <label className="flex flex-col gap-1 text-xs font-bold">
                아이디
                <input
                  value={id}
                  onChange={(event) => setId(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="off"
                  spellCheck={false}
                  required
                  className={INPUT}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold">
                비밀번호
                <input
                  type="password"
                  value={pw}
                  onChange={(event) => setPw(event.target.value)}
                  autoComplete="current-password"
                  required
                  className={INPUT}
                />
              </label>
              {hangul ? <p className="text-xs text-stu-rev">한글이 입력되고 있어요. 한/영 전환을 확인하세요.</p> : null}
              {error ? <p role="alert" className="text-xs text-stu-rev">{error}</p> : null}
              <button type="submit" className={btnClass()} disabled={busy}>
                {busy ? "기록을 받는 중…" : "로그인"}
              </button>
            </form>
          )}
        </Card>
      </main>
    </StudentShell>
  );
}
