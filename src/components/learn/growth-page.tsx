"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { GRADES, getUnit, getUnitsByGrade } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import { badgesOf, levelInfo, STAGES_PER_LEVEL } from "@/lib/growth";
import { resolveLevel, useProgress, type HistoryItem, type ProgressData } from "@/lib/progress";
import { useAccount } from "@/lib/account";
import { useProfiles } from "@/lib/profiles";
import { historyResult, historyUnitLabel, historyWhat } from "@/lib/report";
import { learnHref } from "@/lib/routes";
import type { Grade } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLevel } from "./level";
import { Avatar } from "./profile-menu";
import { StudentShell } from "./student-shell";
import { btnClass } from "./ui";
import { ArtStrip, isStarted, StandardLines, UnitStatus } from "./unit-card";
import { UnitArt } from "./unit-art";
import { standardName } from "@/data/standard-names";
import { unitStyle } from "@/data/unit-theme";

const questionById = new Map(QUESTIONS.map((question) => [question.id, question]));

// 가장 최근에 푼 문제의 학년을 먼저 보여 준다.
export function recentGrade(data: ProgressData): Grade {
  const last = data.attempts[data.attempts.length - 1];
  const grade = Number(last?.q.match(/^g(\d)/)?.[1]);
  return (GRADES as number[]).includes(grade) ? (grade as Grade) : 3;
}

// 나의 성장: 레벨, 단원별 숙달도, 최근 기록, 배지. 넓은 화면은 왼쪽에 레벨·배지를 둔다.
export function GrowthPage() {
  const progress = useProgress();
  const level = levelInfo(progress);
  const { activeProfile } = useProfiles();
  const theme = resolveLevel(progress, progress.settings.grade);
  const done = STAGES_PER_LEVEL - level.toNext;

  return (
    <StudentShell right={<span className="shrink-0 text-[12.5px] font-bold text-stu-sub">{`Lv.${level.level}`}</span>}>
      <main className="mx-auto grid w-full max-w-[1100px] gap-x-10 gap-y-6 px-4 pt-2.5 pb-5 lg:grid-cols-[320px_1fr] lg:grid-rows-[auto_auto_1fr] lg:px-7">
        <section aria-label="레벨" className="flex items-center gap-3.5 lg:col-start-1">
          <Avatar name={activeProfile.name} className="size-14.5 text-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[21px] leading-tight font-extrabold">
              {theme === "el" ? `탐험가 Lv.${level.level}` : `학습 레벨 ${level.level}`}
            </h1>
            <p className="text-[12.5px] text-stu-sub">
              숙달한 스테이지 {level.mastered}개 · 다음 레벨까지 {level.toNext}개
            </p>
            <div aria-hidden className="mt-1.5 flex gap-1">
              {Array.from({ length: STAGES_PER_LEVEL }, (_, index) => (
                <i key={index} className={cn("h-[7px] flex-1 rounded-full", index < done ? "bg-stu-ok" : "bg-stu-track")} />
              ))}
            </div>
          </div>
        </section>
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <UnitList />
          <Recent progress={progress} />
        </div>
        <Badges progress={progress} />
        <SettingsLink />
      </main>
    </StudentShell>
  );
}

// 설정으로 가는 줄: 별명·로그인·화면 스타일·앱 설치는 설정 화면에 모아 둔다.
function SettingsLink() {
  const { activeProfile } = useProfiles();
  const account = useAccount();
  return (
    <Link
      href="/me/settings"
      className="flex items-center justify-between gap-3 self-start border-t border-stu-line py-3.5 hover:bg-stu-bg lg:col-start-1"
    >
      <span className="min-w-0">
        <span className="block text-sm font-bold">설정</span>
        <span className="block text-[12.5px] text-stu-sub">
          {`${activeProfile.name} · ${account ? `${account.id}로 로그인` : "로그인 안 함"} · 화면 스타일 · 앱 설치`}
        </span>
      </span>
      <ChevronRight className="size-4.5 shrink-0" />
    </Link>
  );
}

// 학년 탭 + 단원별 숙달도. 시작하지 않은 단원은 한 줄로 줄인다.
function UnitList() {
  const progress = useProgress();
  const theme = useLevel();
  const [grade, setGrade] = useState<Grade | null>(null);
  const shownGrade = grade ?? (progress.settings.grade as Grade | undefined) ?? recentGrade(progress);
  return (
    <section>
      <div className="mb-2.5 gap-4 md:flex md:items-center md:justify-between">
        <h2 className="text-base font-extrabold">단원별 숙달도</h2>
        <div
          role="tablist"
          aria-label="학년"
          className="mt-2 grid grid-cols-4 rounded-[10px] bg-[#eef1f5] p-[3px] md:mt-0 md:w-80"
        >
          {GRADES.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={item === shownGrade}
              onClick={() => setGrade(item)}
              className={cn(
                "min-h-9 rounded-lg text-[13.5px]",
                item === shownGrade ? "bg-stu-surf font-extrabold shadow-xs" : "font-semibold text-stu-sub hover:text-stu-ink",
              )}
            >
              {item}학년
            </button>
          ))}
        </div>
      </div>
      <ul className="grid gap-x-7 md:grid-cols-2">
        {getUnitsByGrade(shownGrade).map((unit) => {
          const started = isStarted(progress, unit);
          return (
            <li key={unit.id} className="border-t border-stu-line">
              <Link
                href={learnHref(unit.id)}
                style={unitStyle(unit)}
                className={cn("flex gap-3 py-2.5 hover:bg-stu-bg", started ? "items-start" : "items-center")}
              >
                {theme === "el" ? (
                  <UnitArt
                    unitId={unit.id}
                    className={cn("w-13.5 shrink-0 rounded-[10px]", started ? "h-13.5" : "h-10 opacity-55")}
                  />
                ) : (
                  <span className="w-2 shrink-0 self-stretch bg-(--unit-deep)" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <b className="text-sm leading-snug">
                      {unit.number}. {unit.title}
                    </b>
                    <UnitStatus progress={progress} unit={unit} />
                  </span>
                  {started ? <StandardLines progress={progress} unit={unit} spread /> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const when = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

function historyTitle(item: HistoryItem) {
  const code = item.stage ? getUnit(item.unitId)?.standards[item.stage - 1]?.code : undefined;
  return item.kind === "stage" && code ? standardName(code) : historyWhat(item);
}

// 최근 기록: 언제 무엇을 풀었고 어땠는지(최근 10개).
function Recent({ progress }: { progress: ProgressData }) {
  const items = [...progress.history].reverse().slice(0, 10);
  return (
    <section>
      <h2 className="mb-2 text-base font-extrabold">최근 기록</h2>
      {items.length === 0 ? (
        <p className="text-sm text-stu-sub">스테이지나 단원 평가를 끝내면 여기에 기록이 쌓여요.</p>
      ) : (
        <ul className="grid gap-x-7 md:grid-cols-2">
          {items.map((item) => {
            const unit = getUnit(item.unitId);
            return (
              <li
                key={item.t}
                style={unit ? unitStyle(unit) : undefined}
                className="flex items-center gap-3 border-t border-stu-line py-2"
              >
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-(--unit-tint,var(--stu-bg)) text-sm font-extrabold"
                >
                  {unit?.number}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[13.5px] leading-snug">{historyTitle(item)}</b>
                  <span className="block text-[12.5px] text-stu-sub">
                    {historyUnitLabel(item.unitId)} · {when(item.t)}
                  </span>
                </span>
                <span className="shrink-0 text-[13px] font-semibold">{historyResult(item)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const SHOWN_STEMS = 3;

// 오답 노트: 다시 볼 문제를 단원별로 모은다.
export function ReviewList({ progress }: { progress: ProgressData }) {
  const level = useLevel();
  const groups = new Map<string, { id: string; stem: string }[]>();
  for (const id of progress.review) {
    const question = questionById.get(id);
    if (!question || !getUnit(question.unitId)) continue;
    groups.set(question.unitId, [...(groups.get(question.unitId) ?? []), { id, stem: question.stem }]);
  }
  const total = [...groups.values()].reduce((sum, group) => sum + group.length, 0);

  if (total === 0) {
    return (
      <>
        <h1 className="text-xl font-extrabold">오답 노트</h1>
        <div className="mx-auto my-auto w-full max-w-[480px] py-8">
          {level === "el" ? <ArtStrip grade={progress.settings.grade as Grade | undefined} gap /> : null}
          <h2 className="mt-5 text-[19px] font-extrabold">다시 볼 문제가 없어요</h2>
          <p className="mt-0.5 mb-4 text-sm text-stu-sub">틀린 문제는 여기에 모이고, 한 번에 맞히면 빠져요.</p>
          <Link href="/" className={btnClass()}>
            공부하러 가기
          </Link>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">오답 노트</h1>
        <b className="text-stu-rev">{total}개</b>
      </div>
      <p className="mb-3 text-[12.5px] text-stu-sub">한 번에 맞히면 여기에서 빠져요.</p>
      <ul className="grid items-start gap-2.5 md:grid-cols-2">
        {[...groups.entries()].map(([unitId, items]) => {
          const unit = getUnit(unitId)!;
          const count = Math.min(items.length, 10);
          return (
            <li
              key={unitId}
              style={unitStyle(unit)}
              className="unit-tint unit-band relative overflow-hidden rounded-(--stu-r) px-3.5 py-3"
            >
              {level === "el" ? (
                <UnitArt
                  unitId={unitId}
                  className="absolute top-0 right-0 h-18.5 w-24 [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]"
                />
              ) : null}
              <div className={cn("relative", level === "el" && "min-h-14 pr-22")}>
                <p className="text-[12.5px]">
                  {unit.grade}학년 {unit.number}단원
                </p>
                <h2 className="leading-snug font-bold">{unit.title}</h2>
              </div>
              <ul className="relative my-2.5 divide-y divide-black/10 rounded-[10px] bg-white/80 px-3 py-0.5 text-[13px] in-data-[level=hs]:bg-stu-bg">
                {items.slice(0, SHOWN_STEMS).map((item) => (
                  <li key={item.id} className="py-2 leading-[1.45]">
                    {item.stem}
                  </li>
                ))}
                {items.length > SHOWN_STEMS ? (
                  <li className="py-2 text-stu-sub">외 {items.length - SHOWN_STEMS}문제</li>
                ) : null}
              </ul>
              <Link
                href={learnHref(unitId, { retry: items.slice(0, 10).map((item) => item.id) })}
                className={cn(btnClass("secondary"), "text-sm")}
              >
                {count}문제 풀기
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// 배지: 받은 것을 앞에 모은다.
function Badges({ progress }: { progress: ProgressData }) {
  const all = badgesOf(progress);
  const badges = [...all.filter((badge) => badge.earned), ...all.filter((badge) => !badge.earned)];
  const [picked, setPicked] = useState<string | null>(null);
  const selected = badges.find((badge) => badge.id === picked);
  return (
    <section className="lg:col-start-1">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-base font-extrabold">배지</h2>
        <b className="text-sm">{`${badges.filter((badge) => badge.earned).length} / ${badges.length}`}</b>
      </div>
      <div className="grid grid-cols-4 gap-x-1.5 gap-y-2 sm:grid-cols-6 lg:grid-cols-4">
        {badges.map((badge) => (
          <button
            key={badge.id}
            type="button"
            onClick={() => setPicked(badge.id)}
            aria-pressed={badge.id === picked}
            aria-label={`${badge.name}${badge.earned ? ", 받음" : ", 아직 못 받음"}`}
            className={cn(
              "flex flex-col items-center gap-1 rounded-[10px] px-0.5 py-1.5 text-xs leading-[1.3]",
              badge.id === picked && "ring-2 ring-stu-ink",
            )}
          >
            <BadgeIcon icon={badge.icon} earned={badge.earned} />
            <span className={badge.earned ? "font-bold" : "text-stu-sub"}>{badge.name}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 min-h-5 text-[12.5px] text-stu-sub">
        {selected
          ? `${selected.name}: ${selected.rule}${selected.earned ? " · 받았어요!" : ""}`
          : "배지를 누르면 얻는 방법이 보여요."}
      </p>
    </section>
  );
}

function BadgeIcon({ icon, earned }: { icon: string; earned: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("grid size-10.5 shrink-0 place-items-center rounded-full text-[21px]", earned ? "bg-[#fff3d1]" : "bg-stu-bg")}
    >
      <span className={cn(!earned && "opacity-35 grayscale")}>{icon}</span>
    </span>
  );
}

// 스테이지 완료·단원 평가 결과에서 새로 받은 배지를 알려 준다.
// beforeIds: 시작할 때 이미 가진 배지(이어 풀기에도 그대로 전해진다)
export function NewBadges({ beforeIds }: { beforeIds: string[] }) {
  const progress = useProgress();
  const earned = badgesOf(progress).filter((badge) => badge.earned && !beforeIds.includes(badge.id));
  if (earned.length === 0) return null;
  return (
    <section aria-label="새로 받은 배지" className="border-t border-stu-line py-2 first:border-t-0">
      {earned.map((badge) => (
        <div key={badge.id} className="flex items-center gap-3 py-1.5">
          <BadgeIcon icon={badge.icon} earned />
          <div>
            <p className="text-sm font-bold">새 배지 · {badge.name}</p>
            <p className="text-[12.5px] text-stu-sub">{badge.rule}</p>
          </div>
        </div>
      ))}
      <Link href="/me" className="block text-right text-[12.5px] font-bold text-stu-pri hover:underline">
        나의 성장에서 보기
      </Link>
    </section>
  );
}
