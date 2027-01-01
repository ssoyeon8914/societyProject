"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, RotateCcw, Settings } from "lucide-react";
import { GRADES, getUnit, getUnitsByGrade } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import {
  badgesOf,
  levelInfo,
  unitStars,
} from "@/lib/growth";
import {
  masteryOf,
  resolveLevel,
  useProgress,
  type ProgressData,
} from "@/lib/progress";
import { useAccount } from "@/lib/account";
import { useProfiles } from "@/lib/profiles";
import { historyResult, historyUnitLabel, historyWhat, unitAverage } from "@/lib/report";
import { learnHref } from "@/lib/routes";
import type { Grade } from "@/lib/types";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { useLevel } from "./level";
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
  const settings = <SettingsLink />;

  return (
    <StudentShell right={<Chip>{`Lv.${level.level}`}</Chip>}>
      {wide ? (
        <main className="mx-auto grid w-full max-w-[1200px] grid-cols-[320px_1fr] gap-5 px-10 py-6">
          <div className="flex flex-col gap-4">
            {profile}
            {settings}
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
          {settings}
        </main>
      )}
    </StudentShell>
  );
}

// 설정으로 가는 카드: 별명·로그인·화면 스타일·앱 설치는 설정 화면에 모아 둔다.
function SettingsLink() {
  const { activeProfile } = useProfiles();
  const account = useAccount();
  return (
    <Link href="/me/settings" className="block">
      <Card className="flex items-center gap-3 hover:border-stu-pri">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-stu-pri-50 text-stu-pri">
          <Settings className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-extrabold">설정</span>
          <span className="block truncate text-xs text-stu-sub">
            {`${activeProfile.name} · ${account ? `${account.id}로 로그인` : "로그인 안 함"} · 화면 스타일 · 앱 설치`}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-stu-sub" />
      </Card>
    </Link>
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
            return (
              <li key={item.t} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <span className="w-20 shrink-0 text-xs text-stu-sub">{when(item.t)}</span>
                <span className="min-w-0 flex-1 truncate">
                  {historyUnitLabel(item.unitId)} · {historyWhat(item)}
                </span>
                <Chip tone={item.kind === "exam" ? "pri" : "gray"}>{historyResult(item)}</Chip>
              </li>
            );
          })}
        </ul>
      )}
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
