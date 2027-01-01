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
  newBadges,
  unitStars,
} from "@/lib/growth";
import {
  loadProgress,
  masteryOf,
  saveProgress,
  useProgress,
  type ProgressData,
} from "@/lib/progress";
import { learnHref } from "@/lib/routes";
import type { Grade } from "@/lib/types";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { btnClass, Buddy, Card, Chip, MasteryRow, ProgressBar, StuHeader } from "./ui";

const questionById = new Map(QUESTIONS.map((question) => [question.id, question]));

// 가장 최근에 푼 문제의 학년을 먼저 보여 준다.
function recentGrade(data: ProgressData): Grade {
  const last = data.attempts[data.attempts.length - 1];
  const grade = Number(last?.q.match(/^g(\d)/)?.[1]);
  return (GRADES as number[]).includes(grade) ? (grade as Grade) : 3;
}

export function GrowthPage() {
  const progress = useProgress();
  const [grade, setGrade] = useState<Grade | null>(null);
  const shownGrade = grade ?? recentGrade(progress);
  const level = levelInfo(progress);
  const wide = useMediaQuery("(min-width: 1024px)");

  const profile = (
    <Card className="flex items-center gap-4">
      <Buddy size="lg" />
      <div className="min-w-0 flex-1">
        <p className="text-lg font-extrabold">탐험가 Lv.{level.level}</p>
        <p className="text-xs text-stu-sub">
          숙달한 스테이지 {level.mastered}개 · 다음 레벨까지 {level.toNext}개
        </p>
        <ProgressBar value={level.ratio * 100} className="mt-2" />
      </div>
    </Card>
  );

  const units = (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-extrabold">단원별 숙달도</h2>
        <div className="flex gap-1" role="tablist" aria-label="학년">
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
                  {started ? (
                    <Chip tone="pri">{`★ ${stars}/${unit.standards.length * 3}`}</Chip>
                  ) : (
                    <Chip tone="gray">시작 전</Chip>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  {unit.standards.map((standard) => (
                    <MasteryRow
                      key={standard.code}
                      label={standard.code}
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

  const review = <ReviewCard progress={progress} />;
  const badges = <BadgesCard progress={progress} />;
  const transfer = <TransferCard />;

  return (
    <>
      <StuHeader
        backHref="/"
        title="나의 성장"
        subtitle="이 기기에 저장된 기록이에요"
        right={<Chip>{`Lv.${level.level}`}</Chip>}
      />
      {wide ? (
        <main className="mx-auto grid w-full max-w-[1200px] grid-cols-[320px_1fr] gap-5 px-10 py-6">
          <div className="flex flex-col gap-4">
            {profile}
            {badges}
            {transfer}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            {units}
            {review}
          </div>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[760px] flex-col gap-4 px-4 py-5">
          {profile}
          {units}
          {review}
          {badges}
          {transfer}
        </main>
      )}
    </>
  );
}

function ReviewCard({ progress }: { progress: ProgressData }) {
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
        기록은 이 기기에만 저장돼요. 다른 기기에서 이어 하려면 여기서 코드를 만들어, 그 기기의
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
export function NewBadgesCard({ before }: { before: ProgressData }) {
  const progress = useProgress();
  const earned = newBadges(before, progress);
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
