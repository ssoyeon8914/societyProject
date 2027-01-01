"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import {
  addProfile,
  deleteProfile,
  NAME_MAX,
  nameProblem,
  renameProfile,
  switchProfile,
  useProfiles,
} from "@/lib/profiles";
import { useAccount } from "@/lib/account";
import { PROGRESS_KEY } from "@/lib/progress";
import { EXAM_RUN_KEY, RUN_KEY } from "@/lib/stage-run";
import { cn } from "@/lib/utils";
import { btnClass, INPUT, Row } from "./ui";

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full bg-[#ffd24a] text-xs font-bold text-stu-ink",
        className,
      )}
    >
      {name.slice(0, 1)}
    </span>
  );
}

// 새 별명 입력: 잘못되면 그 자리에서 알려 준다.
function NameForm({
  label,
  initial = "",
  exceptId,
  kind = "secondary",
  onDone,
}: {
  label: string;
  initial?: string;
  exceptId?: string;
  kind?: "primary" | "secondary";
  onDone: (name: string) => void;
}) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = nameProblem(name, exceptId);
    if (problem) {
      setError(problem);
      return;
    }
    onDone(name);
    setName("");
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <input
          value={name}
          maxLength={NAME_MAX}
          onChange={(event) => {
            setName(event.target.value);
            setError("");
          }}
          placeholder="별명 (예: 별빛탐험가)"
          aria-label={label}
          className={cn(INPUT, "min-h-10.5 flex-1")}
        />
        <button type="submit" className={cn(btnClass(kind), "min-h-10.5 w-24 shrink-0 px-0 text-sm")}>
          {label}
        </button>
      </div>
      {error ? <p className="text-xs text-stu-rev">{error}</p> : null}
    </form>
  );
}

// 학생 화면 머리말의 프로필: 누르면 누구의 기록인지 고르거나 새 별명을 만든다.
// 휴대폰에서는 아래에서 올라오는 창, 넓은 화면에서는 이름 아래에 펼쳐지는 창.
export function ProfileChip() {
  const account = useAccount();
  const { list, activeProfile } = useProfiles();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const button = opener.current;
    panel.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [open]);

  return (
    <div className="relative min-w-0">
      <button
        ref={opener}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`프로필: ${activeProfile.name}`}
        className="flex min-h-9 max-w-40 items-center gap-2 text-[13px] font-bold"
      >
        <Avatar name={activeProfile.name} className="size-6.5" />
        <span className="truncate">{activeProfile.name}</span>
      </button>
      {open ? (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label="닫기"
            className="fixed inset-0 z-20 cursor-default bg-stu-ink/60 md:bg-transparent"
            onClick={() => setOpen(false)}
          />
          <div
            ref={panel}
            role="dialog"
            aria-label="누구의 기록인가요?"
            tabIndex={-1}
            className="fixed inset-x-0 bottom-0 z-30 flex max-h-[85dvh] flex-col gap-3 overflow-y-auto rounded-t-[18px] bg-stu-surf px-4 pt-4 pb-[calc(1.1rem+env(safe-area-inset-bottom))] outline-none md:absolute md:inset-x-auto md:top-full md:right-0 md:bottom-auto md:mt-1.5 md:w-88 md:rounded-[14px] md:border md:border-stu-line-2 md:pb-4 md:shadow-lg"
          >
            <div className="flex items-center justify-between">
              <p className="text-[19px] font-extrabold md:text-base">누구의 기록인가요?</p>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setOpen(false)}
                className="grid size-8.5 place-items-center rounded-full bg-black/5 hover:bg-black/10"
              >
                <X className="size-4.5" />
              </button>
            </div>
            <ul className="flex flex-col gap-1">
              {list.map((profile) => (
                <li key={profile.id}>
                  <button
                    type="button"
                    onClick={() => {
                      switchProfile(profile.id);
                      setOpen(false);
                    }}
                    aria-pressed={profile.id === activeProfile.id}
                    className={cn(
                      "flex min-h-12 w-full items-center gap-3 rounded-(--stu-r) px-3 text-left text-sm font-bold",
                      profile.id === activeProfile.id ? "bg-stu-bg" : "hover:bg-stu-bg",
                    )}
                  >
                    <Avatar name={profile.name} className="size-9 text-[15px]" />
                    <span className="flex-1 truncate">{profile.name}</span>
                    {profile.id === activeProfile.id ? (
                      <Check className="size-5 text-stu-ok" strokeWidth={3} aria-hidden />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
            <NameForm
              label="추가"
              kind="primary"
              onDone={(name) => {
                addProfile(name);
                setOpen(false);
              }}
            />
            <p className="text-[12.5px] leading-[1.45] text-stu-sub">
              {account ? `${account.id} 계정으로 기록이 이어져요.` : "기록은 이 기기에만 저장돼요."} 실제 이름 대신 별명을 써
              주세요.
            </p>
            <div className="flex gap-2">
              <Link
                href="/me/settings"
                onClick={() => setOpen(false)}
                className={cn(btnClass("secondary"), "min-h-10.5 text-sm")}
              >
                프로필 관리
              </Link>
              {account ? null : (
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className={cn(btnClass("secondary"), "min-h-10.5 text-sm")}
                >
                  로그인하기
                </Link>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

// 설정 화면의 프로필 관리: 이름 고치기, 다른 별명으로 바꾸기, 지우기.
export function ProfileRow() {
  const account = useAccount();
  const { list, activeProfile } = useProfiles();
  const [confirming, setConfirming] = useState(false);
  const others = list.filter((profile) => profile.id !== activeProfile.id);
  return (
    <Row className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <Avatar name={activeProfile.name} className="size-9.5 text-[15px]" />
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-bold">{activeProfile.name}</h3>
          <p className="text-[12.5px] text-stu-sub">지금 이 기록의 주인이에요</p>
        </div>
      </div>
      <NameForm
        key={activeProfile.id}
        label="이름 바꾸기"
        exceptId={activeProfile.id}
        onDone={(name) => renameProfile(activeProfile.id, name)}
      />
      {others.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {others.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => switchProfile(profile.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stu-line bg-stu-surf py-0.5 pr-2.5 pl-0.5 text-xs font-bold hover:border-stu-pri"
            >
              <Avatar name={profile.name} className="size-6" />
              {profile.name}(으)로 바꾸기
            </button>
          ))}
        </div>
      ) : null}
      <NameForm label="새 별명" onDone={(name) => addProfile(name)} />
      {list.length > 1 ? (
        confirming ? (
          <div className="flex flex-col gap-2 rounded-xl bg-stu-rev-50 p-3">
            <p className="text-xs text-stu-ink">
              &lsquo;{activeProfile.name}&rsquo;의 기록(숙달도·별·오답 노트)이 모두 지워져요.
              {account ? " 같은 계정을 쓰는 다른 기기에서도 지워져요." : ""} 지울까요?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={cn(btnClass("secondary"), "min-h-10 text-sm")} onClick={() => setConfirming(false)}>
                그대로 두기
              </button>
              <button
                type="button"
                className="min-h-10 rounded-(--stu-r) bg-stu-rev text-sm font-bold text-white"
                onClick={() => {
                  deleteProfile(activeProfile.id, [PROGRESS_KEY, RUN_KEY, EXAM_RUN_KEY]);
                  setConfirming(false);
                }}
              >
                지우기
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="self-start text-xs font-bold text-stu-sub underline">
            이 별명과 기록 지우기
          </button>
        )
      ) : null}
    </Row>
  );
}
