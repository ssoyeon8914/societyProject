"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardPaste, Copy, RotateCcw } from "lucide-react";
import { GRADES, getUnit, getUnitsByGrade } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import {
  badgesOf,
  exportCode,
  importCode,
  levelInfo,
  mergeProgress,
  unitStars,
} from "@/lib/growth";
import {
  loadProgress,
  masteryOf,
  resolveLevel,
  saveProgress,
  setShortChoice,
  setTheme,
  useProgress,
  type ProgressData,
  type ThemeSetting,
} from "@/lib/progress";
import { learnHref } from "@/lib/routes";
import type { Grade, Unit } from "@/lib/types";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { useLevel } from "./level";
import { InstallCard } from "./install-card";
import { ProfileCard } from "./profile-menu";
import { SyncCard } from "./sync-card";
import { StudentShell } from "./student-shell";
import { btnClass, Buddy, Card, Chip, MasteryRow, ProgressBar } from "./ui";
import { standardName } from "@/data/standard-names";

const questionById = new Map(QUESTIONS.map((question) => [question.id, question]));

// 가장 최근에 푼 문제의 학년을 먼저 보여 준다.
export function recentGrade(data: ProgressData): Grade {
  const last = data.attempts[data.attempts.length - 1];
  const grade = Number(last?.q.match(/^g(\d)/)?.[1]);
  return (GRADES as number[]).includes(grade) ? (grade as Grade) : 3;
}

export function GrowthPage() {
  const progress = useProgress();
  const level = levelInfo(progress);
  const wide = useMediaQuery("(min-width: 1024px)");
  const theme = resolveLevel(progress, progress.settings.grade);

  const profile = (
    <Card className="flex items-center gap-4">
      {theme === "el" ? <Buddy size="lg" /> : null}
      <div className="min-w-0 flex-1">
        <p className="text-lg font-extrabold">
          {theme === "el" ? `탐험가 Lv.${level.level}` : `학습 레벨 ${level.level}`}
        </p>
        <p className="text-xs text-stu-sub">
          숙달한 스테이지 {level.mastered}개 · 다음 레벨까지 {level.toNext}개
        </p>
        <ProgressBar value={level.ratio * 100} className="mt-2" />
      </div>
    </Card>
  );

  const units = <UnitGrid title="단원별 숙달도" />;

  const badges = <BadgesCard progress={progress} />;
  const transfer = <TransferCard />;
  const style = (
    <>
      <ThemeCard setting={progress.settings.theme} />
      <ShortChoiceCard on={progress.settings.shortChoice} />
    </>
  );

  return (
    <StudentShell right={<Chip>{`Lv.${level.level}`}</Chip>}>
      {wide ? (
        <main className="mx-auto grid w-full max-w-[1200px] grid-cols-[320px_1fr] gap-5 px-10 py-6">
          <div className="flex flex-col gap-4">
            {profile}
            <ProfileCard />
            <SyncCard />
            {style}
            <InstallCard />
            {transfer}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            {units}
            <RecentCard progress={progress} />
            {badges}
          </div>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[760px] flex-col gap-4 px-4 py-5">
          {profile}
          {units}
          <RecentCard progress={progress} />
          {badges}
          <ProfileCard />
          <SyncCard />
          {style}
          <InstallCard />
          {transfer}
        </main>
      )}
    </StudentShell>
  );
}

// 학년 탭 + 단원 카드(숙달도·별). 나의 성장과 학생 공부방이 함께 쓴다.
// grade를 주면 그 학년만 보여 주고 학년 탭은 숨긴다(학생 홈).
export function UnitGrid({ title, grade: fixedGrade }: { title: string; grade?: Grade }) {
  const progress = useProgress();
  const theme = useLevel();
  const [grade, setGrade] = useState<Grade | null>(null);
  const shownGrade =
    fixedGrade ?? grade ?? (progress.settings.grade as Grade | undefined) ?? recentGrade(progress);
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-extrabold">{title}</h2>
        <div className={cn("flex gap-1", fixedGrade && "hidden")} role="tablist" aria-label="학년">
          {GRADES.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={item === shownGrade}
              onClick={() => setGrade(item)}
              className={cn(
                "min-h-9 rounded-lg px-3 text-sm font-bold",
                item === shownGrade ? "bg-stu-pri-50 text-stu-pri" : "text-stu-sub hover:bg-stu-surf",
              )}
            >
              {item}학년
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {getUnitsByGrade(shownGrade).map((unit) => {
          const stars = unitStars(progress, unit);
          const started = unit.standards.some((standard) => masteryOf(progress, standard.code) !== null);
          return (
            <Link key={unit.id} href={learnHref(unit.id)} className="group">
              <Card className="h-full transition-colors group-hover:border-stu-pri">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <p className="text-[14px] leading-snug font-bold">
                    {unit.number}. {unit.title}
                  </p>
                  {started && theme === "el" ? (
                    <Chip tone="pri">{`★ ${stars}/${unit.standards.length * 3}`}</Chip>
                  ) : started ? (
                    <Chip tone="pri">{`숙달 ${unitAverage(progress, unit)}%`}</Chip>
                  ) : (
                    <Chip tone="gray">시작 전</Chip>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  {unit.standards.map((standard) => (
                    <MasteryRow
                      key={standard.code}
                      label={standardName(standard.code)}
                      value={masteryOf(progress, standard.code)}
                    />
                  ))}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

// 최근 기록: 언제 무엇을 풀었고 어땠는지(최근 10개).
function RecentCard({ progress }: { progress: ProgressData }) {
  const items = [...progress.history].reverse().slice(0, 10);
  const when = (t: number) => {
    const d = new Date(t);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  return (
    <Card>
      <h2 className="mb-2 text-base font-extrabold">최근 기록</h2>
      {items.length === 0 ? (
        <p className="text-sm text-stu-sub">스테이지나 단원 평가를 끝내면 여기에 기록이 쌓여요.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-stu-line text-sm">
          {items.map((item) => {
            const unit = getUnit(item.unitId);
            const what =
              item.kind === "exam" ? "단원 평가" : item.kind === "review" ? "틀린 문제 다시 풀기" : `스테이지 ${item.stage}`;
            const result =
              item.kind === "exam"
                ? `${item.score}점 (${item.correct}/${item.total})`
                : `한 번에 ${item.first}/${item.total}`;
            return (
              <li key={item.t} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <span className="w-20 shrink-0 text-xs text-stu-sub">{when(item.t)}</span>
                <span className="min-w-0 flex-1 truncate">
                  {unit ? `${unit.grade}학년 ${unit.number}단원` : item.unitId} · {what}
                </span>
                <Chip tone={item.kind === "exam" ? "pri" : "gray"}>{result}</Chip>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function unitAverage(progress: ProgressData, unit: Unit) {
  const values = unit.standards.map((standard) => masteryOf(progress, standard.code) ?? 0);
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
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

export function ReviewCard({ progress }: { progress: ProgressData }) {
  const groups = new Map<string, { title: string; ids: string[]; stems: string[] }>();
  for (const id of progress.review) {
    const question = questionById.get(id);
    if (!question) continue;
    const unit = getUnit(question.unitId);
    const group = groups.get(question.unitId) ?? {
      title: unit ? `${unit.grade}학년 ${unit.number}단원 ${unit.title}` : question.unitId,
      ids: [],
      stems: [],
    };
    group.ids.push(id);
    group.stems.push(question.stem);
    groups.set(question.unitId, group);
  }
  const total = [...groups.values()].reduce((sum, group) => sum + group.ids.length, 0);

  return (
    <Card>
      <div className="mb-2 flex items-center gap-2">
        <h2 className="text-base font-extrabold">오답 노트</h2>
        <Chip tone={total > 0 ? "rev" : "gray"}>{`${total}개`}</Chip>
      </div>
      {total === 0 ? (
        <p className="text-sm text-stu-sub">
          다시 볼 문제가 없어요. 틀린 문제는 여기에 모이고, 한 번에 맞히면 빠져요.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-stu-line">
          {[...groups.entries()].map(([unitId, group]) => (
            <li key={unitId} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">
                  {group.title} <Chip tone="rev" className="ml-1">{`${group.ids.length}`}</Chip>
                </p>
                <p className="truncate text-xs text-stu-sub">{group.stems.slice(0, 2).join(" · ")}</p>
              </div>
              <Link
                href={learnHref(unitId, { retry: group.ids.slice(0, 10) })}
                className={cn(btnClass("secondary"), "min-h-10 text-sm sm:w-36")}
              >
                <RotateCcw className="size-4" />
                {`${Math.min(group.ids.length, 10)}문제 풀기`}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function BadgesCard({ progress }: { progress: ProgressData }) {
  const badges = badgesOf(progress);
  const [picked, setPicked] = useState<string | null>(null);
  const selected = badges.find((badge) => badge.id === picked);
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-extrabold">배지</h2>
        <Chip>{`${badges.filter((badge) => badge.earned).length} / ${badges.length}`}</Chip>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {badges.map((badge) => (
          <button
            key={badge.id}
            type="button"
            onClick={() => setPicked(badge.id)}
            aria-pressed={badge.id === picked}
            title={badge.rule}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl bg-stu-bg px-1 py-2 text-[11px] leading-tight text-stu-sub",
              badge.id === picked && "ring-2 ring-stu-pri",
            )}
          >
            <span className={cn("text-2xl", !badge.earned && "opacity-30 grayscale")}>{badge.icon}</span>
            <span className={cn(badge.earned && "font-bold text-stu-ink")}>{badge.name}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-5 text-xs text-stu-sub">
        {selected
          ? `${selected.name}: ${selected.rule}${selected.earned ? " · 받았어요!" : ""}`
          : "배지를 누르면 얻는 방법이 보여요."}
      </p>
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
      setMessage("코드를 복사했어요. 다른 기기의 '나의 성장'에 붙여 넣으세요.");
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
      <h2 className="text-base font-extrabold">기록 옮기기</h2>
      <p className="mt-1 text-xs leading-5 text-stu-sub">
        로그인하지 않고 다른 기기에서 이어 하려면 여기서 코드를 만들어, 그 기기의
        &lsquo;나의 성장&rsquo;에 붙여 넣으세요. 두 기기의 기록이 합쳐져요.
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
    </Card>
  );
}

// 스테이지 완료·단원 평가 결과에서 새로 받은 배지를 알려 준다.
// beforeIds: 시작할 때 이미 가진 배지(이어 풀기에도 그대로 전해진다)
export function NewBadgesCard({ beforeIds }: { beforeIds: string[] }) {
  const progress = useProgress();
  const earned = badgesOf(progress).filter((badge) => badge.earned && !beforeIds.includes(badge.id));
  if (earned.length === 0) return null;
  return (
    <Card className="flex flex-col gap-2">
      {earned.map((badge) => (
        <div key={badge.id} className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-stu-pri-50 text-xl">{badge.icon}</span>
          <div>
            <p className="text-sm font-bold">새 배지 · {badge.name}</p>
            <p className="text-xs text-stu-sub">{badge.rule}</p>
          </div>
        </div>
      ))}
      <Link href="/me" className="text-right text-xs font-bold text-stu-pri">
        나의 성장에서 보기 →
      </Link>
    </Card>
  );
}
