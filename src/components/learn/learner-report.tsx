"use client";

import { useEffect, useState } from "react";
import type { ProfilesDoc, RecordDoc } from "@/lib/merge";
import { parseProgress } from "@/lib/progress";
import { fromDoc } from "@/lib/record-doc";
import { historyResult, historyUnitLabel, historyWhat, summarize, type LearnerSummary } from "@/lib/report";
import { callApi } from "@/lib/sync";
import { Chip, MasteryRow } from "./ui";

type Response = { id: string; profiles: ProfilesDoc["profiles"]; records: Record<string, RecordDoc | null> };
type Learner = { id: string; name: string; summary: LearnerSummary };

const when = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// 선생님(관리자)이 보는 한 계정의 학습 기록. 읽기만 하고 고치지 않는다.
export function LearnerReport({ id }: { id: string }) {
  const [learners, setLearners] = useState<Learner[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    callApi<Response>(`/users/records?id=${encodeURIComponent(id)}`)
      .then((data) => {
        if (!alive) return;
        setLearners(
          data.profiles.map((profile) => {
            const doc = data.records[profile.id];
            return { id: profile.id, name: profile.name, summary: summarize(doc ? fromDoc(doc) : parseProgress("")) };
          }),
        );
      })
      .catch((problem) => alive && setError(problem instanceof Error ? problem.message : "기록을 불러오지 못했어요."));
    return () => {
      alive = false;
    };
  }, [id]);

  if (error) return <p role="alert" className="text-xs text-stu-rev">{error}</p>;
  if (!learners) return <p className="text-xs text-stu-sub">기록을 불러오는 중…</p>;
  if (learners.length === 0) {
    return (
      <p className="rounded-xl bg-stu-bg p-3 text-xs leading-5 text-stu-sub">
        아직 서버에 올라온 기록이 없어요. 이 계정으로 로그인한 기기에서 공부하면 기록이 모여요.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {learners.map((learner) => (
        <LearnerCard key={learner.id} name={learner.name} summary={learner.summary} />
      ))}
    </div>
  );
}

function LearnerCard({ name, summary }: { name: string; summary: LearnerSummary }) {
  const { lastAt, solved, firstRate, review, units, weak, recent } = summary;
  return (
    <section aria-label={`${name}의 기록`} className="flex flex-col gap-3 rounded-xl bg-stu-bg p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <h3 className="mr-1 text-sm font-extrabold">{name}</h3>
        <Chip tone="gray">{lastAt ? `최근 ${when(lastAt)}` : "아직 안 풀었어요"}</Chip>
        <Chip tone="gray">{`푼 문제 ${solved}개`}</Chip>
        {firstRate !== null ? <Chip tone="ok">{`한 번에 맞힘 ${firstRate}%`}</Chip> : null}
        <Chip tone={review > 0 ? "rev" : "gray"}>{`오답 노트 ${review}개`}</Chip>
      </div>

      {units.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-bold text-stu-sub">단원별 숙달도 · 단원 평가 최고 점수</p>
          {units.map(({ unit, mastery, exam }) => (
            <div key={unit.id} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <MasteryRow label={`${unit.grade}-${unit.number} ${unit.title}`} value={mastery} />
              </div>
              <span className="w-12 shrink-0 text-right text-xs font-bold text-stu-sub">{exam === null ? "평가 -" : `${exam}점`}</span>
            </div>
          ))}
        </div>
      ) : null}

      {weak.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-stu-sub">도움이 필요한 곳(숙달 70% 미만)</p>
          <ul className="flex flex-col gap-0.5 text-xs">
            {weak.map((item) => (
              <li key={item.code} className="flex gap-2">
                <span className="w-9 shrink-0 font-extrabold text-stu-rev">{item.mastery}%</span>
                <span className="min-w-0 flex-1 truncate">
                  {item.unit.grade}학년 {item.unit.number}단원 · {item.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {recent.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-stu-sub">최근 기록</p>
          <ul className="flex flex-col gap-0.5 text-xs">
            {recent.map((item) => (
              <li key={item.t} className="flex items-center gap-2">
                <span className="w-20 shrink-0 text-stu-sub">{when(item.t)}</span>
                <span className="min-w-0 flex-1 truncate">
                  {historyUnitLabel(item.unitId)} · {historyWhat(item)}
                </span>
                <span className="shrink-0 font-bold">{historyResult(item)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
