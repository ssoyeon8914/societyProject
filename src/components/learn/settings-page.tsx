"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronDown, ClipboardPaste, Copy } from "lucide-react";
import { exportCode, importCode, mergeProgress } from "@/lib/growth";
import {
  loadProgress,
  saveProgress,
  setShortChoice,
  setTheme,
  useProgress,
  type ThemeSetting,
} from "@/lib/progress";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { InstallCard } from "./install-card";
import { ProfileCard } from "./profile-menu";
import { StudentShell } from "./student-shell";
import { SyncCard } from "./sync-card";
import { btnClass, Card } from "./ui";

// 설정: 나의 성장에서 성장 기록과 나눈 화면. 별명·로그인, 화면, 앱 설치, 코드로 옮기기.
export function SettingsPage() {
  const progress = useProgress();
  const wide = useMediaQuery("(min-width: 1024px)");
  const records = (
    <Group title="내 기록">
      <ProfileCard />
      <SyncCard />
      <TransferCard />
    </Group>
  );
  const screen = (
    <Group title="화면">
      <ThemeCard setting={progress.settings.theme} />
      <ShortChoiceCard on={progress.settings.shortChoice} />
      <InstallCard />
    </Group>
  );
  return (
    <StudentShell>
      <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 py-5 lg:px-10 lg:py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-extrabold">설정</h1>
          <Link href="/me" className="text-xs font-bold text-stu-pri">
            ← 나의 성장
          </Link>
        </div>
        {wide ? (
          <div className="grid grid-cols-2 items-start gap-5">
            {records}
            {screen}
          </div>
        ) : (
          <>
            {records}
            {screen}
          </>
        )}
      </main>
    </StudentShell>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3" aria-label={title}>
      <h2 className="text-sm font-extrabold text-stu-sub">{title}</h2>
      {children}
    </section>
  );
}

// 3학년 단답을 보기에서 고를지: 한글 입력이 어려운 저학년을 위해 기본은 켜 둔다.
function ShortChoiceCard({ on }: { on: boolean }) {
  return (
    <Card className="flex items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-extrabold">단답 문제</h2>
        <p className="text-xs leading-5 text-stu-sub">
          3학년 단답을 보기 4개 중에서 골라요. 끄면 답을 직접 써요.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="3학년 단답을 보기에서 고르기"
        onClick={() => setShortChoice(!on)}
        className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors", on ? "bg-stu-pri" : "bg-[#cbd2de]")}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white transition-[left]", on ? "left-[18px]" : "left-0.5")} />
      </button>
    </Card>
  );
}

const THEME_OPTIONS: { value: ThemeSetting; label: string; note: string }[] = [
  { value: "auto", label: "자동", note: "학년에 맞게(초등은 밝게)" },
  { value: "el", label: "밝게", note: "캐릭터·별·단원 지도" },
  { value: "hs", label: "차분하게", note: "진도표·숙달도 중심" },
];

// 화면 스타일: 고학년이 캐릭터·별을 유치하게 느끼면 차분한 화면으로 바꿀 수 있다.
function ThemeCard({ setting }: { setting: ThemeSetting }) {
  return (
    <Card>
      <h2 className="text-base font-extrabold">화면 스타일</h2>
      <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="화면 스타일">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={setting === option.value}
            onClick={() => setTheme(option.value)}
            className={cn(
              "flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-(--stu-r) border-2 px-1 py-2 text-center",
              setting === option.value
                ? "border-stu-pri bg-stu-pri-50 text-stu-pri"
                : "border-stu-line bg-stu-surf text-stu-ink hover:border-stu-pri",
            )}
          >
            <span className="text-sm font-bold">{option.label}</span>
            <span className="text-[11px] leading-tight text-stu-sub">{option.note}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-stu-sub">이 기기의 모든 학생 화면에 적용돼요.</p>
    </Card>
  );
}

function TransferCard() {
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");

  async function makeCode() {
    setCode(await exportCode(loadProgress()));
    setMessage("");
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage("코드를 복사했어요. 다른 기기의 '설정 → 기록 옮기기'에 붙여 넣으세요.");
    } catch {
      setMessage("복사하지 못했어요. 코드 칸을 길게 눌러 직접 복사해 주세요.");
    }
  }

  async function bringIn() {
    try {
      const other = await importCode(input);
      const merged = mergeProgress(loadProgress(), other);
      saveProgress(merged);
      setInput("");
      setMessage(`기록을 합쳤어요. 풀이 기록 ${other.attempts.length}개를 가져왔어요.`);
    } catch {
      setMessage("코드를 읽지 못했어요. 'SAHOE1.'로 시작하는 코드 전체를 붙여 넣었는지 확인해 주세요.");
    }
  }

  return (
    <Card>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
          <span>
            <span className="block text-base font-extrabold">기록 옮기기(코드)</span>
            <span className="block text-xs text-stu-sub">로그인하지 않고 다른 기기로 옮길 때</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-stu-sub transition-transform group-open:rotate-180" />
        </summary>
      <p className="mt-3 text-xs leading-5 text-stu-sub">
        여기서 코드를 만들어 그 기기의 &lsquo;나의 성장 → 설정 → 기록 옮기기&rsquo;에 붙여 넣으세요. 두 기기의 기록이 합쳐져요.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {code ? (
          <>
            <textarea
              readOnly
              value={code}
              aria-label="내 기록 코드"
              onFocus={(event) => event.target.select()}
              className="h-20 w-full resize-none rounded-xl border-2 border-stu-line bg-stu-bg p-2 font-mono text-[11px] break-all"
            />
            <button type="button" className={btnClass()} onClick={copyCode}>
              <Copy className="size-4" />
              코드 복사
            </button>
          </>
        ) : (
          <button type="button" className={btnClass("secondary")} onClick={makeCode}>
            기록 코드 만들기
          </button>
        )}
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="다른 기기에서 만든 코드를 붙여 넣으세요"
          aria-label="다른 기기의 기록 코드"
          className="mt-2 h-20 w-full resize-none rounded-xl border-2 border-stu-line bg-stu-surf p-2 font-mono text-[11px] break-all outline-none focus:border-stu-pri"
        />
        <button
          type="button"
          className={btnClass("secondary")}
          disabled={!input.trim()}
          onClick={bringIn}
        >
          <ClipboardPaste className="size-4" />
          불러와서 합치기
        </button>
        {message ? <p className="text-xs leading-5 text-stu-pri">{message}</p> : null}
      </div>
      </details>
    </Card>
  );
}

