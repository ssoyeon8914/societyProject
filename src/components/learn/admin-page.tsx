"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useAccount } from "@/lib/account";
import { callApi } from "@/lib/sync";
import { cn } from "@/lib/utils";
import { LearnerReport } from "./learner-report";
import { StudentShell } from "./student-shell";
import { btnClass, Card } from "./ui";

type User = { id: string; admin: boolean; note: string; createdAt: string | null; lastLogin: string | null };
type Issued = { id: string; password: string; reset: boolean };

const day = (value: string) => new Date(value).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });
const message = (error: unknown) => (error instanceof Error ? error.message : "요청하지 못했어요.");
const SMALL = "min-h-9 w-auto px-3 text-xs";

// 계정 관리: 추가·비밀번호 재발급·삭제. 권한은 서버가 확인한다.
export function AdminPage() {
  const account = useAccount();
  return (
    <StudentShell>
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-5">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-extrabold">계정 관리 · 학습 기록</h1>
          <Link href="/me/settings" className="text-xs font-bold text-stu-pri">
            설정으로
          </Link>
        </div>
        {account?.admin ? <Users /> : <Card><p className="text-sm">관리자 계정으로 로그인해야 볼 수 있어요.</p></Card>}
      </main>
    </StudentShell>
  );
}

function Users() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; action: "reset" | "remove" } | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [id, setId] = useState("");
  const [note, setNote] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    callApi<{ users: User[] }>("/users")
      .then((data) => alive && setUsers(data.users))
      .catch((problem) => alive && setError(message(problem)));
    return () => {
      alive = false;
    };
  }, [reload]);

  // 저장소 목록은 1분쯤 늦게 바뀔 수 있어, 바꾼 내용은 다시 읽지 않고 화면에 바로 반영한다.
  async function run(action: "add" | "reset" | "remove", target: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setIssued(null);
    try {
      const result = await callApi<{ id: string; password?: string }>("/users", "POST", { action, id: target, note });
      if (result.password) setIssued({ id: result.id, password: result.password, reset: action === "reset" });
      if (action === "add") {
        const user = { id: result.id, admin: false, note: note.trim(), createdAt: new Date().toISOString(), lastLogin: null };
        setUsers((all) => [...(all ?? []), user]);
        setId("");
        setNote("");
      }
      if (action === "remove") setUsers((all) => (all ?? []).filter((user) => user.id !== target));
      setConfirm(null);
    } catch (problem) {
      setError(message(problem));
    } finally {
      setBusy(false);
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    void run("add", id.trim().toLowerCase());
  }

  const input = "min-h-10 w-full rounded-(--stu-r) border-2 border-stu-line bg-stu-surf px-3 text-sm outline-none focus:border-stu-pri";
  return (
    <>
      <Card>
        <form onSubmit={add} className="flex flex-col gap-2">
          <h2 className="text-base font-extrabold">새 계정</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-bold">
              아이디
              <input value={id} onChange={(event) => setId(event.target.value)} required maxLength={32} autoCapitalize="off" autoComplete="off" spellCheck={false} placeholder="영문 소문자·숫자 3자 이상" className={input} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold">
              메모
              <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={30} placeholder="실제 이름 대신 별명으로" className={input} />
            </label>
          </div>
          <button type="submit" disabled={busy} className={cn(btnClass(), "min-h-10 text-sm")}>
            계정 만들기
          </button>
        </form>
      </Card>
      {issued ? <IssuedCard issued={issued} onClose={() => setIssued(null)} /> : null}
      {error ? (
        <p role="alert" className="text-sm text-stu-rev">
          {error}{" "}
          {users === null ? (
            <button type="button" className="font-bold underline" onClick={() => { setError(""); setReload(reload + 1); }}>
              다시 불러오기
            </button>
          ) : null}
        </p>
      ) : null}
      <Card>
        <h2 className="text-base font-extrabold">{users ? `계정 ${users.length}개` : "계정을 불러오는 중…"}</h2>
        <p className="text-xs text-stu-sub">&lsquo;기록&rsquo;을 누르면 그 계정의 별명별 학습 기록(숙달도·단원 평가·최근 기록)을 볼 수 있어요.</p>
        <ul className="mt-1 flex flex-col divide-y divide-stu-line">
          {(users ?? []).map((user) => (
            <li key={user.id} className="flex flex-col gap-2 py-3 last:pb-0">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{user.id}{user.admin ? " · 관리자" : ""}</p>
                  <p className="text-xs text-stu-sub">
                    {[
                      user.note,
                      user.createdAt ? `${day(user.createdAt)} 추가` : "",
                      user.lastLogin ? `최근 로그인 ${day(user.lastLogin)}` : "아직 로그인 안 함",
                    ].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-expanded={viewing === user.id}
                  className={cn(btnClass(viewing === user.id ? "primary" : "secondary"), SMALL)}
                  onClick={() => setViewing(viewing === user.id ? null : user.id)}
                >
                  기록
                </button>
                {user.admin ? null : (
                  <>
                    <button type="button" className={cn(btnClass("secondary"), SMALL)} onClick={() => setConfirm({ id: user.id, action: "reset" })}>
                      재발급
                    </button>
                    <button type="button" className={cn(btnClass("secondary"), SMALL)} onClick={() => setConfirm({ id: user.id, action: "remove" })}>
                      삭제
                    </button>
                  </>
                )}
              </div>
              {viewing === user.id ? <LearnerReport id={user.id} /> : null}
              {confirm?.id === user.id ? (
                <div className="flex flex-col gap-2 rounded-xl bg-stu-rev-50 p-3 text-xs leading-5">
                  <p>
                    {confirm.action === "remove"
                      ? "계정과 서버에 있는 학습 기록이 모두 지워지고 되돌릴 수 없어요. 지울까요?"
                      : "새 비밀번호를 만들까요? 예전 비밀번호와 로그인은 1~2분 안에 풀려요. 기록은 그대로예요."}
                  </p>
                  <div className="flex gap-2">
                    <button type="button" className={cn(btnClass("secondary"), SMALL)} onClick={() => setConfirm(null)}>
                      취소
                    </button>
                    <button type="button" disabled={busy} className={cn(btnClass(), SMALL)} onClick={() => void run(confirm.action, user.id)}>
                      {confirm.action === "remove" ? "계정 지우기" : "재발급하기"}
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-xs leading-5 text-stu-sub">
        관리자 계정은 여기서 바꿀 수 없어요. 가족이 아닌 만 14세 미만 학생에게 계정을 줄 때는 보호자 동의가 필요한지 먼저 확인해 주세요.
      </p>
    </>
  );
}

function IssuedCard({ issued, onClose }: { issued: Issued; onClose: () => void }) {
  const [copied, setCopied] = useState("");
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("복사했어요.");
    } catch {
      setCopied("복사하지 못했어요. 비밀번호를 길게 눌러 직접 복사해 주세요.");
    }
  }
  const guide = `사회 탐험 ${issued.reset ? "비밀번호를 새로 만들었어요" : "계정을 만들었어요"}.\n주소: ${window.location.origin}/login\n아이디: ${issued.id}\n비밀번호: ${issued.password}`;
  return (
    <Card className="flex flex-col gap-2">
      <h2 className="text-base font-extrabold">{issued.id} 비밀번호</h2>
      <p className="rounded-xl bg-stu-bg p-3 text-center font-mono text-lg font-bold select-all">{issued.password}</p>
      <p className="text-xs text-stu-sub">닫으면 다시 볼 수 없어요. 지금 전달하거나 적어 두세요.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={cn(btnClass(), SMALL)} onClick={() => void copy(guide)}>전달 문구 복사</button>
        <button type="button" className={cn(btnClass("secondary"), SMALL)} onClick={() => void copy(issued.password)}>비밀번호만 복사</button>
        <button type="button" className={cn(btnClass("secondary"), SMALL)} onClick={onClose}>닫기</button>
      </div>
      {copied ? <p role="status" className="text-xs text-stu-pri">{copied}</p> : null}
    </Card>
  );
}
