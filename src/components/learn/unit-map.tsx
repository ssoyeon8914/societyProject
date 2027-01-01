"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown, Lock, Play } from "lucide-react";
import { getQuestionsByUnit } from "@/data/questions";
import { standardName } from "@/data/standard-names";
import {
  isCleared,
  isExamOpen,
  isStageOpen,
  masteryOf,
  setLockStages,
  stageKey,
  useProgress,
  EXAM_MINUTES,
  setStageOptions,
  STAGE_SIZES,
  type StageDifficulty,
} from "@/lib/progress";
import { useAccount } from "@/lib/account";
import { levelInfo } from "@/lib/growth";
import { learnHref } from "@/lib/routes";
import { runKey, runProgress, useActiveRun, useExamRun, type SavedRun } from "@/lib/stage-run";
import type { Unit } from "@/lib/types";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { useLevel } from "./level";
import { btnClass, Chip, MasteryRow, Percent, pickClass, Stars, StuHeader, Toggle } from "./ui";
import { UnitArt } from "./unit-art";

type MapNode = {
  key: string;
  kind: "stage" | "exam";
  number: number;
  title: string;
  detail: string;
  open: boolean;
  cleared: boolean;
  stars: number;
  mastery: number | null;
  count: number;
};

// 단원 지도: 스테이지(성취기준)를 차례로 놓고 지금 할 것 하나를 크게, 마지막에 단원 평가를 둔다.
export function UnitMap({ unit }: { unit: Unit }) {
  const account = useAccount();
  const progress = useProgress();
  const pool = getQuestionsByUnit(unit.id);
  const exam = progress.exams[unit.id];
  const locked = progress.settings.lockStages;

  const nodes: MapNode[] = [
    ...unit.standards.map((standard, index) => ({
      key: standard.code,
      kind: "stage" as const,
      number: index + 1,
      // 학생에게는 성취기준 코드·원문 대신 짧은 이름을 보여 준다.
      title: standardName(standard.code),
      detail: "",
      open: isStageOpen(progress, unit, index),
      cleared: isCleared(progress, unit.id, standard.code),
      stars: progress.best[stageKey(unit.id, standard.code)] ?? 0,
      mastery: masteryOf(progress, standard.code),
      count: pool.filter((question) => question.standardCode === standard.code).length,
    })),
    {
      key: "exam",
      kind: "exam",
      number: unit.standards.length + 1,
      title: "단원 평가",
      detail: "단원 전체에서 10문제를 골라 힌트 없이 풀어요.",
      open: isExamOpen(progress, unit),
      cleared: Boolean(exam),
      stars: 0,
      mastery: null,
      count: pool.length,
    },
  ];

  const totalStars = nodes.reduce((sum, node) => sum + node.stars, 0);
  const reviewIds = progress.review.filter((id) => pool.some((question) => question.id === id));
  const wide = useMediaQuery("(min-width: 1024px)");
  // 풀던 스테이지나 평가가 있으면 버튼을 "이어서"로 바꾼다.
  const active = useActiveRun();
  const examRun = useExamRun(unit.id);
  const resumeOf = (node: MapNode) =>
    node.kind === "exam"
      ? examRun
        ? { done: Object.keys(examRun.answers).length, total: examRun.qids.length }
        : null
      : active?.key === runKey(unit.id, node.number)
        ? runProgress(active as SavedRun<{ result?: unknown }>)
        : null;
  // 지금 할 곳: 풀던 스테이지 → 열려 있고 아직 안 끝낸 첫 칸 → 마지막 칸(단원 평가)
  const current =
    nodes.find((node) => node.kind === "stage" && node.open && resumeOf(node)) ??
    nodes.find((node) => node.open && !node.cleared) ??
    nodes[nodes.length - 1];
  const level = useLevel();
  const stageNodes = nodes.filter((node) => node.kind === "stage");
  const unitMastery = Math.round(
    stageNodes.reduce((sum, node) => sum + (node.mastery ?? 0), 0) / stageNodes.length,
  );
  const { stageSize, difficulty } = progress.settings;
  const difficultyLabel = DIFFICULTIES.find((item) => item.value === difficulty)?.label;

  return (
    <>
      <StuHeader
        backHref="/"
        title={unit.title}
        subtitle={`${unit.grade}학년 ${unit.semester}학기 · ${unit.number}단원`}
        right={
          <Link href="/me" aria-label="나의 성장 보기" className="shrink-0 text-right leading-tight hover:underline">
            {level === "el" ? (
              <span className="block text-[13px] font-bold text-stu-star-ink">{`★ ${totalStars}/${unit.standards.length * 3}`}</span>
            ) : (
              <span className="block text-[13px] font-bold">{`숙달 ${unitMastery}%`}</span>
            )}
            <span className="block text-[12.5px] text-stu-sub">{`Lv.${levelInfo(progress).level}`}</span>
          </Link>
        }
      />
      {level === "el" ? (
        <div className="unit-tint px-4 pb-4 lg:hidden">
          <UnitArt unitId={unit.id} className="h-36 rounded-(--stu-r) sm:h-52" />
        </div>
      ) : null}
      <main className="mx-auto grid w-full max-w-[1100px] gap-x-7 px-4 py-3 lg:grid-cols-[1fr_330px] lg:px-7 lg:py-5">
        <section className="min-w-0" aria-label="스테이지">
          {level === "el" ? (
            <ol className="flex flex-col gap-2 lg:gap-3">
              {nodes.map((node) => (
                <li key={node.key}>
                  <StageBlock
                    unit={unit}
                    node={node}
                    now={node.key === current.key}
                    resume={resumeOf(node)}
                    bestScore={exam?.best}
                    stageSize={stageSize}
                  />
                </li>
              ))}
            </ol>
          ) : (
            <ProgressTable
              unit={unit}
              nodes={nodes}
              suggested={current.key}
              bestScore={exam?.best}
              resumeOf={resumeOf}
            />
          )}
        </section>

        <aside className="mt-3 lg:mt-0">
          <div className="flex items-center justify-between gap-3 border-t border-stu-line py-3 lg:border-t-0 lg:pt-0">
            <div>
              <p className="text-sm font-bold">
                다시 볼 문제{" "}
                <span className={cn(reviewIds.length > 0 ? "text-stu-rev" : "font-medium text-stu-sub")}>
                  {reviewIds.length}개
                </span>
              </p>
              <p className="text-[12.5px] text-stu-sub">틀린 문제가 모이고, 한 번에 맞히면 빠져요.</p>
            </div>
            {reviewIds.length > 0 ? (
              <Link
                href={learnHref(unit.id, { retry: reviewIds.slice(0, 10) })}
                aria-label={`다시 볼 문제 ${Math.min(reviewIds.length, 10)}개 풀기`}
                className={cn(btnClass("secondary"), "min-h-9 w-auto shrink-0 px-3.5 text-[13px]")}
              >
                풀기
              </Link>
            ) : null}
          </div>
          <Folding
            open={wide}
            title="스테이지 설정"
            note={`${stageSize}문제 · ${difficultyLabel}${locked ? " · 차례대로 열기" : ""}`}
          >
            <StageOptions />
            <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-stu-line pt-3">
              <div>
                <p className="text-sm font-bold">스테이지 차례대로 열기</p>
                <p className="text-[12.5px] leading-[1.45] text-stu-sub">
                  끄면 모든 스테이지와 단원 평가를 바로 풀 수 있어요. (선생님 설정)
                </p>
              </div>
              <Toggle on={locked} label="스테이지 차례대로 열기" onChange={setLockStages} />
            </div>
          </Folding>
          <p className="border-t border-stu-line pt-3 text-[12.5px] leading-[1.5] text-stu-sub">
            숙달도는 최근 10번 풀이의 정답률이에요. 70% 이상이면 초록색이 돼요.{" "}
            {account
              ? `${account.id} 계정으로 기록이 이어져요.`
              : "기록은 이 기기에만 저장돼요. 설정에서 로그인하면 다른 기기에서도 이어져요."}
          </p>
        </aside>
      </main>
    </>
  );
}

// 좁은 화면에서는 접어 두고, 넓은 화면에서는 펼쳐 둔다.
function Folding({ open, title, note, children }: { open: boolean; title: string; note: string; children: ReactNode }) {
  if (open) {
    return (
      <section className="border-t border-stu-line py-3">
        <h2 className="mb-1 text-sm font-bold">{title}</h2>
        {children}
      </section>
    );
  }
  return (
    <details className="group border-t border-stu-line py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-sm font-bold">{title}</span>
          <span className="block text-[12.5px] text-stu-sub">{note}</span>
        </span>
        <ChevronDown className="size-4.5 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}

// 밝은 화면의 스테이지 한 칸: 지금 할 것은 단원 색으로 크게, 마친 것은 초록, 잠긴 것은 회색.
function StageBlock({
  unit,
  node,
  now,
  resume,
  bestScore,
  stageSize,
}: {
  unit: Unit;
  node: MapNode;
  now: boolean;
  resume: { done: number; total: number } | null;
  bestScore?: number;
  stageSize: number;
}) {
  const exam = node.kind === "exam";
  const href = learnHref(unit.id, exam ? { exam: true } : { stage: node.number });
  const name = exam ? node.title : `${node.number}. ${node.title}`;
  const stars = node.cleared && !exam ? <Stars count={node.stars} className="mr-1.5" /> : null;
  const score =
    exam && bestScore !== undefined ? <b className="text-stu-ok">최고 {bestScore}점</b> : null;
  const mastery =
    node.mastery === null ? null : (
      <>
        숙달도 <Percent value={node.mastery} />
      </>
    );

  if (!node.open) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-(--stu-r) bg-[#eceff4] px-3.5 py-3 text-[#4a5466] lg:px-4.5 lg:py-4">
        <div>
          <p className="font-bold">{name}</p>
          <p className="text-[12.5px]">{exam ? "스테이지를 모두 마치면 열려요" : "앞 스테이지를 마치면 열려요"}</p>
        </div>
        <Lock className="size-5 shrink-0" aria-label="잠김" />
      </div>
    );
  }

  if (now) {
    const label = resume
      ? `이어서 풀기 (${resume.done}/${resume.total})`
      : node.cleared
        ? exam
          ? "단원 평가 다시 보기"
          : "다시 도전"
        : exam
          ? "단원 평가 시작"
          : `스테이지 ${node.number} 시작`;
    return (
      <div className="unit-tint relative overflow-hidden rounded-(--stu-r) p-3.5 lg:min-h-64 lg:py-6 lg:pr-[46%] lg:pl-6">
        <UnitArt
          unitId={unit.id}
          className="absolute inset-y-0 right-0 hidden w-[47%] [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)] lg:block"
        />
        <p className="text-[12.5px]">{node.cleared ? "모두 마쳤어요" : "지금 할 차례"}</p>
        <h2 className="text-xl leading-tight font-extrabold lg:my-1 lg:text-[26px]">{name}</h2>
        <p className="mt-1 mb-3 text-[12.5px] leading-[1.5] lg:mb-5">
          {exam
            ? node.detail
            : `문제 ${node.count}개 중 ${Math.min(stageSize, node.count)}문제 · 풀 때마다 다른 문제`}
          {mastery || score || stars ? (
            <span className="block">
              {stars}
              {mastery}
              {score}
            </span>
          ) : null}
        </p>
        <Link href={href} className={cn(btnClass(), "lg:w-auto lg:max-w-60")}>
          <Play className="size-3.5 fill-current" />
          {label}
        </Link>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-(--stu-r) px-3.5 py-3 lg:px-4.5 lg:py-4",
        node.cleared ? "bg-stu-ok-50" : "bg-stu-surf ring-1 ring-stu-line-2 ring-inset",
      )}
    >
      <div>
        <p className="font-bold">{name}</p>
        <p className="text-[13px]">
          {stars}
          {mastery}
          {score}
          {!mastery && !score && !node.cleared ? <span className="text-stu-sub">시작 전</span> : null}
        </p>
      </div>
      <Link
        href={href}
        aria-label={`${name} ${node.cleared ? "다시 풀기" : "시작하기"}`}
        className={cn(btnClass("secondary"), "min-h-9 w-auto shrink-0 px-3.5 text-[13px] whitespace-nowrap")}
      >
        {resume ? `이어서 (${resume.done}/${resume.total})` : node.cleared ? "다시 도전" : "시작"}
      </Link>
    </div>
  );
}

// 중고등 테마: 그림·별 대신 학습 진도표로 보여 준다.
function ProgressTable({
  unit,
  nodes,
  suggested,
  bestScore,
  resumeOf,
}: {
  unit: Unit;
  nodes: MapNode[];
  suggested: string;
  bestScore?: number;
  resumeOf: (node: MapNode) => { done: number; total: number } | null;
}) {
  return (
    <>
      <h2 className="mb-2 text-base font-bold">학습 진도표</h2>
      <ol className="flex flex-col gap-2">
        {nodes.map((node) => {
          const href =
            node.kind === "exam"
              ? learnHref(unit.id, { exam: true })
              : learnHref(unit.id, { stage: node.number });
          const status =
            node.kind === "exam"
              ? bestScore === undefined
                ? { tone: "gray" as const, text: "응시 전" }
                : { tone: "ok" as const, text: `최고 ${bestScore}점` }
              : node.mastery === null
                ? { tone: "gray" as const, text: "시작 전" }
                : node.mastery >= 70
                  ? { tone: "ok" as const, text: "숙달" }
                  : { tone: "rev" as const, text: "보완" };
          return (
            <li key={node.key}>
              <div
                className={cn(
                  "flex flex-col gap-3 rounded-(--stu-r) px-3.5 py-3 sm:flex-row sm:items-center",
                  node.key === suggested ? "unit-band" : "border border-stu-line-2",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] font-bold text-stu-sub">
                      {node.kind === "exam" ? "단원 평가" : `스테이지 ${node.number}`}
                    </span>
                    <Chip tone={status.tone}>{status.text}</Chip>
                    {!node.open ? <Chip tone="gray">잠김</Chip> : null}
                  </div>
                  <p className="mt-1 text-[15px] leading-snug font-semibold">{node.detail || node.title}</p>
                  {node.kind === "stage" ? (
                    <div className="mt-2">
                      <MasteryRow label="숙달도" value={node.mastery} />
                    </div>
                  ) : null}
                </div>
                {node.open ? (
                  <Link
                    href={href}
                    className={cn(
                      btnClass(node.key === suggested ? "primary" : "secondary"),
                      "min-h-10 whitespace-nowrap sm:w-36",
                    )}
                  >
                    {node.kind === "exam"
                      ? "평가 보기"
                      : resumeOf(node)
                        ? `이어서 (${resumeOf(node)?.done}/${resumeOf(node)?.total})`
                        : node.cleared
                          ? "다시 학습"
                          : "학습하기"}
                  </Link>
                ) : (
                  <button type="button" disabled className={cn(btnClass("secondary"), "min-h-10 whitespace-nowrap sm:w-36")}>
                    <Lock className="size-4" />
                    잠김
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

const DIFFICULTIES: { value: StageDifficulty; label: string }[] = [
  { value: "easy", label: "쉽게" },
  { value: "mix", label: "섞어서" },
  { value: "hard", label: "어렵게" },
];

// 스테이지 문제 수와 먼저 뽑을 난이도. 문항이 적은 스테이지는 있는 만큼 낸다.
function StageOptions() {
  const { stageSize, difficulty, examMinutes } = useProgress().settings;
  return (
    <>
      <Choices
        label="문제 수"
        value={stageSize}
        options={STAGE_SIZES.map((size) => ({ value: size, label: `${size}문제` }))}
        onPick={(value) => setStageOptions({ stageSize: value })}
      />
      <Choices
        label="난이도"
        value={difficulty}
        options={DIFFICULTIES}
        onPick={(value) => setStageOptions({ difficulty: value })}
      />
      <Choices
        label="단원 평가 제한 시간"
        value={examMinutes}
        options={EXAM_MINUTES.map((minutes) => ({ value: minutes, label: minutes === 0 ? "없음" : `${minutes}분` }))}
        onPick={(value) => setStageOptions({ examMinutes: value })}
      />
      <p className="mt-2 text-[12.5px] leading-[1.45] text-stu-sub">
        문제가 적은 스테이지는 있는 만큼 나와요. 쉽게·어렵게는 그 난이도 문제를 먼저 골라요.
      </p>
    </>
  );
}

function Choices<Value extends string | number>({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onPick: (value: Value) => void;
}) {
  return (
    <>
      <p className="mt-2 mb-1 text-[12.5px] text-stu-sub">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            onClick={() => onPick(option.value)}
            className={cn(pickClass(option.value === value), "min-h-10 flex-1")}
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
}
