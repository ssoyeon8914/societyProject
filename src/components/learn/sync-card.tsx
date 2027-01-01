"use client";

import Link from "next/link";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useAccount, type Account } from "@/lib/account";
import { useProfiles } from "@/lib/profiles";
import {
  importLocal, localRecords, logout, markAsked, readMeta, syncNow, useSyncState, type SyncState,
} from "@/lib/sync";
import { cn } from "@/lib/utils";
import { btnClass, INPUT, Row } from "./ui";

const STATUS: Record<SyncState, string> = {
  idle: "",
  syncing: "기록을 맞추는 중이에요…",
  ok: "",
  offline: "인터넷이 연결되면 저절로 맞춰요. 공부는 계속할 수 있어요.",
  error: "지금은 맞추지 못했어요. 기록은 이 기기에 있고, 나중에 다시 맞춰요.",
  login: "다시 로그인해 주세요. 그동안 공부한 기록은 이 기기에 남아 있어요.",
  off: "지금은 동기화를 쓸 수 없어요. 기록은 이 기기에 저장돼요.",
};

// 설정 화면의 "기록 이어 가기": 로그인 안내, 동기화 상태, 로그아웃
export function SyncRow() {
  const account = useAccount();
  return (
    <Row className="flex flex-col gap-2">
      {account ? (
        <>
          <h3 className="text-[15px] font-bold">기록 이어 가기</h3>
          <AccountBox key={account.uid} account={account} />
        </>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-bold">기록 이어 가기</h3>
            <p className="text-[12.5px] leading-[1.45] text-stu-sub">
              로그인하면 휴대폰·태블릿·PC에서 기록이 이어져요. 로그인하지 않아도 공부할 수 있어요.
            </p>
          </div>
          <Link href="/login" className={cn(btnClass(), "min-h-10 w-auto shrink-0 text-sm")}>
            로그인
          </Link>
        </div>
      )}
    </Row>
  );
}

function AccountBox({ account }: { account: Account }) {
  const state = useSyncState();
  const [panel, setPanel] = useState<"" | "import" | "logout" | "unsent">("");
  const [erase, setErase] = useState(false);
  const [busy, setBusy] = useState(false);
  const at = readMeta(account.uid).at;
  const time = at
    ? new Date(at).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";

  async function leave(force = false) {
    setBusy(true);
    const done = await logout({ erase, force });
    if (!done) {
      setBusy(false);
      setPanel("unsent");
    }
  }

  return (
    <>
      <p className="text-sm">
        <b>{account.id}</b>
        <span className="text-xs text-stu-sub">{time ? ` · 마지막으로 맞춘 때 ${time}` : ""}</span>
      </p>
      {STATUS[state] ? (
        <p role="status" className="text-[12.5px] leading-[1.5] text-stu-sub">
          {STATUS[state]}
        </p>
      ) : null}
      {state === "login" ? (
        <Link href="/login" className={cn(btnClass(), "min-h-10 text-sm")}>
          다시 로그인
        </Link>
      ) : (
        <button
          type="button"
          className={cn(btnClass("secondary"), "min-h-10 text-sm")}
          disabled={state === "syncing"}
          onClick={() => void syncNow()}
        >
          <RefreshCw className="size-4" />
          지금 맞추기
        </button>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-stu-sub">
        {account.admin ? (
          <Link href="/admin" className="text-stu-pri underline">
            계정 관리
          </Link>
        ) : null}
        <button type="button" className="underline" onClick={() => setPanel(panel === "import" ? "" : "import")}>
          이 기기의 기록 담기
        </button>
        <button type="button" className="underline" onClick={() => setPanel(panel === "logout" ? "" : "logout")}>
          로그아웃
        </button>
      </div>
      {panel === "import" ? <ImportPanel onDone={() => setPanel("")} /> : null}
      {panel === "logout" || panel === "unsent" ? (
        <div className="flex flex-col gap-2 rounded-xl bg-stu-bg p-3 text-[12.5px] leading-[1.5]">
          {panel === "unsent" ? (
            <p role="alert">
              아직 올리지 못한 기록이 있어요. 지금 지우면 그 기록은 되살릴 수 없어요.
            </p>
          ) : (
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={erase} onChange={(event) => setErase(event.target.checked)} />
              <span>
                이 기기에서 기록도 지우기 <span className="text-stu-sub">(여럿이 쓰는 기기라면 골라 주세요)</span>
              </span>
            </label>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={cn(btnClass("secondary"), "min-h-10 text-sm")} onClick={() => setPanel("")}>
              취소
            </button>
            <button
              type="button"
              disabled={busy}
              className={cn(btnClass(), "min-h-10 text-sm")}
              onClick={() => void leave(panel === "unsent")}
            >
              {panel === "unsent" ? "지우고 로그아웃" : "로그아웃"}
            </button>
          </div>
        </div>
      ) : null}
      <p className="text-xs leading-[1.5] text-stu-sub">
        아이폰은 사파리와 홈 화면 앱에서 각각 로그인해야 해요.
      </p>
    </>
  );
}

// 로그인하기 전에 이 기기에 쌓인 기록을 계정에 담는다. 원래 기록은 그대로 둔다.
export function ImportPanel({ onDone }: { onDone: () => void }) {
  const account = useAccount();
  const { list } = useProfiles();
  const [locals] = useState(localRecords);
  const [choice, setChoice] = useState<Record<string, string>>(() => (account ? readMeta(account.uid).from ?? {} : {}));
  const [error, setError] = useState("");
  const chosen = (id: string) => (choice[id] === "new" || list.some((item) => item.id === choice[id]) ? choice[id] : "");

  function finish(save: boolean) {
    try {
      const picked = locals.map((profile) => ({ profile, target: chosen(profile.id) }));
      if (save) for (const { profile, target } of picked) if (target) importLocal(profile, target);
      markAsked();
      onDone();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "담지 못했어요.");
    }
  }

  if (locals.length === 0) return <p className="text-xs text-stu-sub">로그인하기 전에 이 기기에서 공부한 기록이 없어요.</p>;
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-stu-bg p-3">
      <p className="text-sm font-bold">이 기기의 기록을 담을까요?</p>
      {locals.map((profile) => (
        <label key={profile.id} className="flex flex-col gap-1 text-xs">
          <span>
            <b>{profile.name}</b> · 푼 문제 {profile.attempts}개
          </span>
          <select
            value={chosen(profile.id)}
            onChange={(event) => setChoice((all) => ({ ...all, [profile.id]: event.target.value }))}
            className={cn(INPUT, "px-2")}
          >
            <option value="">담지 않기</option>
            <option value="new">새 별명으로 담기</option>
            {list.map((item) => (
              <option key={item.id} value={item.id}>
                {`'${item.name}'에 합치기`}
              </option>
            ))}
          </select>
        </label>
      ))}
      {error ? <p role="alert" className="text-xs text-stu-rev">{error}</p> : null}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={cn(btnClass("secondary"), "min-h-10 text-sm")} onClick={() => finish(false)}>
          나중에
        </button>
        <button
          type="button"
          className={cn(btnClass(), "min-h-10 text-sm")}
          disabled={locals.every((profile) => !chosen(profile.id))}
          onClick={() => finish(true)}
        >
          담기
        </button>
      </div>
      <p className="text-xs leading-[1.5] text-stu-sub">원래 기록은 이 기기에도 그대로 남아요.</p>
    </div>
  );
}
