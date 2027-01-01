"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardCheck, Lock, Play, RotateCcw, Sprout } from "lucide-react";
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
import { btnClass, Card, Chip, MasteryRow, Stars, StuHeader } from "./ui";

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

// 단원 지도: 스테이지(성취기준)를 길 위에 놓고, 마지막에 단원 평가를 둔다.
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
      detail: "단원 전체에서 문제를 골라 실제 평가처럼 풀어요. 힌트 없이 한 번에 풀고 채점해요.",
      open: isExamOpen(progress, unit),
      cleared: Boolean(exam),
      stars: 0,
      mastery: null,
      count: pool.length,
    },
  ];

  // 처음에는 "지금 할 곳"(열려 있고 아직 안 끝낸 첫 칸)을 고른다.
  const suggested = nodes.find((node) => node.open && !node.cleared) ?? nodes[nodes.length - 1];
  const [picked, setPicked] = useState<string | null>(null);
  const selected = nodes.find((node) => node.key === picked) ?? suggested;
  const totalStars = nodes.reduce((sum, node) => sum + node.stars, 0);
  const reviewIds = progress.review.filter((id) => pool.some((question) => question.id === id));
  const horizontal = useMediaQuery("(min-width: 1280px)");
  // 풀던 스테이지: 버튼을 "이어서 풀기"로 바꾼다.
  const active = useActiveRun();
  const examRun = useExamRun(unit.id);
  const resumeOf = (node: MapNode) =>
    node.kind === "stage" && active?.key === runKey(unit.id, node.number)
      ? runProgress(active as SavedRun<{ result?: unknown }>)
      : null;
  const level = useLevel();
  const stageNodes = nodes.filter((node) => node.kind === "stage");
  const unitMastery = Math.round(
    stageNodes.reduce((sum, node) => sum + (node.mastery ?? 0), 0) / stageNodes.length,
  );

  return (
    <>
      <StuHeader
        backHref="/"
        title={unit.title}
        subtitle={`${unit.grade}학년 ${unit.semester}학기 · ${unit.number}단원`}
        right={
          <div className="flex items-center gap-1.5">
            {level === "el" ? (
              <Chip>{`★ ${totalStars} / ${unit.standards.length * 3}`}</Chip>
            ) : (
              <Chip>{`숙달 ${unitMastery}%`}</Chip>
            )}
            <Link
              href="/me"
              className="inline-flex items-center gap-1 rounded-full bg-stu-pri px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white hover:bg-stu-pri-d"
            >
              <Sprout className="size-3.5" />
              {`Lv.${levelInfo(progress).level}`}
            </Link>
          </div>
        }
      />
      <main className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 py-5 lg:grid-cols-[1fr_320px] lg:gap-5 lg:px-10 lg:py-6">
        <section className="flex min-w-0 flex-col gap-3">
          {level === "el" ? (
            <>
              <div>
                <p className="text-xs text-stu-sub">단원 지도</p>
                <h1 className="text-xl font-extrabold lg:text-2xl">
                  스테이지를 차례로 풀고 단원 평가에 도전해요
                </h1>
              </div>
              <Card className="overflow-x-auto p-2">
                <MapPath
                  nodes={nodes}
                  selected={selected.key}
                  suggested={suggested.key}
                  horizontal={horizontal}
                  onPick={setPicked}
                />
              </Card>
              <NodeDetail
                unit={unit}
                node={selected}
                bestScore={exam?.best}
                resume={selected.kind === "exam" && examRun ? { done: Object.keys(examRun.answers).length, total: examRun.qids.length } : resumeOf(selected)}
              />
            </>
          ) : (
            <ProgressTable
              unit={unit}
              nodes={nodes}
              suggested={suggested.key}
              bestScore={exam?.best}
              resumeOf={resumeOf}
            />
          )}
        </section>

        <aside className="flex flex-col gap-3">
          {/* 중고등 진도표에는 숙달도가 이미 있어서 이 카드는 밝은 테마에서만 보여 준다. */}
          <Card className={cn(level === "hs" && "hidden")}>
            <p className="mb-2 text-sm font-bold">이 단원 숙달도</p>
            <div className="flex flex-col gap-2">
              {nodes
                .filter((node) => node.kind === "stage")
                .map((node) => (
                  <MasteryRow key={node.key} label={node.title} value={node.mastery} />
                ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-stu-sub">
              최근 10번 풀이의 정답률이에요. 70% 이상이면 초록색이 돼요.
            </p>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold">다시 볼 문제</p>
              <Chip tone={reviewIds.length > 0 ? "rev" : "gray"}>{`${reviewIds.length}개`}</Chip>
            </div>
            <p className="mt-1 text-xs leading-5 text-stu-sub">
              틀린 문제가 모여요. 한 번에 맞히면 빠지고, 스테이지에서도 먼저 나와요.
            </p>
            {reviewIds.length > 0 ? (
              <Link
                href={learnHref(unit.id, { retry: reviewIds.slice(0, 10) })}
                className={cn(btnClass("secondary"), "mt-3")}
              >
                <RotateCcw className="size-4" />
                {`다시 볼 문제 ${Math.min(reviewIds.length, 10)}개 풀기`}
              </Link>
            ) : null}
          </Card>
          <StageOptionsCard />
          <Card className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">스테이지 차례대로 열기</p>
              <p className="text-xs leading-5 text-stu-sub">
                끄면 모든 스테이지와 단원 평가를 바로 풀 수 있어요. (선생님 설정)
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={locked}
              aria-label="스테이지 차례대로 열기"
              onClick={() => setLockStages(!locked)}
              className={cn(
                "relative h-6 w-10 shrink-0 rounded-full transition-colors",
                locked ? "bg-stu-pri" : "bg-[#cbd2de]",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-5 rounded-full bg-white transition-[left]",
                  locked ? "left-[18px]" : "left-0.5",
                )}
              />
            </button>
          </Card>
          <p className="px-1 text-xs leading-5 text-stu-sub">
            {account
              ? `${account.id} 계정으로 기록이 이어져요. 다른 기기에서도 같은 아이디로 로그인하세요.`
              : "기록은 이 기기의 브라우저에만 저장돼요. 나의 성장 → 설정에서 로그인하면 다른 기기에서도 이어져요."}
          </p>
        </aside>
      </main>
    </>
  );
}

// 세로 길(휴대폰·태블릿)과 가로 길(넓은 PC). 칸 가운데를 점선 곡선으로 잇는다.
function MapPath({
  nodes,
  selected,
  suggested,
  horizontal,
  onPick,
}: {
  nodes: MapNode[];
  selected: string;
  suggested: string;
  horizontal: boolean;
  onPick: (key: string) => void;
}) {
  const width = horizontal ? 720 : 320;
  const height = horizontal ? 250 : nodes.length * 130;
  const points = nodes.map((_, index) =>
    horizontal
      ? {
          x: 90 + (index * 540) / Math.max(1, nodes.length - 1),
          y: index % 2 === 0 ? 70 : 150,
        }
      : { x: index % 2 === 0 ? 90 : 230, y: 50 + index * 130 },
  );
  const path = points
    .map((point, index) => {
      if (index === 0) return `M ${point.x} ${point.y}`;
      const prev = points[index - 1];
      return horizontal
        ? `C ${(prev.x + point.x) / 2} ${prev.y}, ${(prev.x + point.x) / 2} ${point.y}, ${point.x} ${point.y}`
        : `C ${prev.x} ${prev.y + 65}, ${point.x} ${point.y - 65}, ${point.x} ${point.y}`;
    })
    .join(" ");

  return (
    <div className="relative mx-auto" style={{ width, height }}>
      <svg width={width} height={height} className="absolute inset-0" aria-hidden>
        <path
          d={path}
          fill="none"
          stroke="var(--stu-pri-100)"
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray="2 18"
        />
      </svg>
      {nodes.map((node, index) => {
        const point = points[index];
        const isSelected = node.key === selected;
        return (
          <button
            key={node.key}
            type="button"
            onClick={() => onPick(node.key)}
            aria-pressed={isSelected}
            aria-label={`${node.title}${node.open ? "" : " (잠김)"}`}
            className="absolute flex w-[150px] -translate-x-1/2 -translate-y-[30px] flex-col items-center"
            style={{ left: point.x, top: point.y }}
          >
            <span
              className={cn(
                "grid size-[60px] place-items-center rounded-full text-[22px] font-black text-white shadow-[0_4px_0_rgba(0,0,0,0.12)]",
                !node.open && "bg-[#cbd2de]",
                node.open && node.cleared && "bg-stu-ok",
                node.open && !node.cleared && "bg-stu-pri",
                isSelected && "ring-[6px] ring-stu-pri-100",
                node.key === suggested && !isSelected && "animate-pulse",
              )}
            >
              {!node.open ? (
                <Lock className="size-6" />
              ) : node.kind === "exam" ? (
                <ClipboardCheck className="size-7" />
              ) : (
                node.number
              )}
            </span>
            <span
              className={cn(
                "mt-1.5 rounded-[10px] border bg-stu-surf px-2 py-0.5 text-[13px] font-bold",
                isSelected ? "border-stu-pri text-stu-pri" : "border-stu-line",
              )}
            >
              {node.title}
            </span>
            {node.kind === "stage" ? <Stars count={node.stars} className="text-[13px]" /> : null}
          </button>
        );
      })}
    </div>
  );
}

function NodeDetail({
  unit,
  node,
  bestScore,
  resume,
}: {
  unit: Unit;
  node: MapNode;
  bestScore?: number;
  resume: { done: number; total: number } | null;
}) {
  const stageSize = useProgress().settings.stageSize;
  const lockReason =
    node.kind === "exam" ? "스테이지를 모두 마치면 열려요" : "앞 스테이지를 마치면 열려요";
  const href =
    node.kind === "exam"
      ? learnHref(unit.id, { exam: true })
      : learnHref(unit.id, { stage: node.number });
  const label =
    node.kind === "exam"
      ? resume
        ? `단원 평가 이어서 (${resume.done}/${resume.total})`
        : bestScore === undefined
          ? "단원 평가 시작"
          : "단원 평가 다시 보기"
      : resume
        ? `이어서 풀기 (${resume.done}/${resume.total})`
        : node.cleared
          ? "다시 도전"
          : `스테이지 ${node.number} 시작`;

  return (
    <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-stu-pri">
            {node.kind === "exam" ? "단원 평가" : `스테이지 ${node.number}`}
          </span>
          {node.kind === "stage" ? <Stars count={node.stars} className="text-sm" /> : null}
          {node.kind === "exam" && bestScore !== undefined ? (
            <Chip tone="ok">{`최고 ${bestScore}점`}</Chip>
          ) : null}
          {!node.open ? <Chip tone="gray">잠김</Chip> : null}
        </div>
        <p className="mt-1 text-[15px] leading-snug font-semibold">{node.detail || node.title}</p>
        <p className="mt-1 text-xs text-stu-sub">
          {node.open
            ? node.kind === "exam"
              ? "바로 평가지와 같은 방식으로 10문항을 골라요"
              : `문제 ${node.count}개 중 ${Math.min(stageSize, node.count)}문제 · 풀 때마다 다른 문제가 나와요`
            : lockReason}
        </p>
      </div>
      {node.open ? (
        <Link href={href} className={cn(btnClass(), "whitespace-nowrap sm:w-auto sm:min-w-52")}>
          {node.kind === "exam" ? <ClipboardCheck className="size-4" /> : <Play className="size-4" />}
          {label}
        </Link>
      ) : (
        <button type="button" disabled className={cn(btnClass(), "whitespace-nowrap sm:w-auto sm:min-w-52")}>
          <Lock className="size-4" />
          {lockReason}
        </button>
      )}
    </Card>
  );
}

// 중고등 테마: 지도·별 대신 학습 진도표로 보여 준다.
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
      <div>
        <p className="text-xs text-stu-sub">학습 진도표</p>
        <h1 className="text-xl font-extrabold lg:text-2xl">성취기준별로 학습하고 단원 평가로 확인해요</h1>
      </div>
      <ol className="flex flex-col gap-3">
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
              <Card
                className={cn(
                  "flex flex-col gap-3 sm:flex-row sm:items-center",
                  node.key === suggested && "border-stu-pri",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-stu-pri">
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
                      "whitespace-nowrap sm:w-36",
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
                  <button type="button" disabled className={cn(btnClass("secondary"), "whitespace-nowrap sm:w-36")}>
                    <Lock className="size-4" />
                    잠김
                  </button>
                )}
              </Card>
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
function StageOptionsCard() {
  const { stageSize, difficulty, examMinutes } = useProgress().settings;
  const option = (active: boolean) =>
    cn(
      "min-h-10 rounded-[10px] border-[1.5px] px-2 text-[13px] font-bold",
      active ? "border-stu-pri bg-stu-pri-50 text-stu-pri" : "border-stu-line bg-stu-surf text-stu-sub hover:text-stu-ink",
    );
  return (
    <Card className="flex flex-col gap-3">
      <p className="text-sm font-bold">스테이지 설정</p>
      <p className="-mb-1.5 text-xs text-stu-sub">문제 수</p>
      <div role="radiogroup" aria-label="문제 수" className="grid grid-cols-3 gap-1.5">
        {STAGE_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={stageSize === size}
            onClick={() => setStageOptions({ stageSize: size })}
            className={option(stageSize === size)}
          >
            {size}문제
          </button>
        ))}
      </div>
      <p className="-mb-1.5 text-xs text-stu-sub">난이도</p>
      <div role="radiogroup" aria-label="난이도" className="grid grid-cols-3 gap-1.5">
        {DIFFICULTIES.map((item) => (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={difficulty === item.value}
            onClick={() => setStageOptions({ difficulty: item.value })}
            className={option(difficulty === item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="-mb-1.5 text-xs text-stu-sub">단원 평가 제한 시간</p>
      <div role="radiogroup" aria-label="단원 평가 제한 시간" className="grid grid-cols-4 gap-1.5">
        {EXAM_MINUTES.map((minutes) => (
          <button
            key={minutes}
            type="button"
            role="radio"
            aria-checked={examMinutes === minutes}
            onClick={() => setStageOptions({ examMinutes: minutes })}
            className={option(examMinutes === minutes)}
          >
            {minutes === 0 ? "없음" : `${minutes}분`}
          </button>
        ))}
      </div>
      <p className="text-xs leading-5 text-stu-sub">
        문제가 적은 스테이지는 있는 만큼 나와요. 쉽게·어렵게는 그 난이도 문제를 먼저 골라요.
      </p>
    </Card>
  );
}
