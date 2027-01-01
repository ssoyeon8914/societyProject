// 교사 화면은 /teacher 아래에 모으고 입장 코드로 연다. 학생 화면은 / , /unit/…/learn, /me, /review.
export const TEACHER_HOME = "/teacher";

export function teacherGradeHref(grade: number) {
  return `/teacher/grade/${grade}`;
}

export function teacherUnitHref(unitId: string, page?: "prepare" | "practice") {
  return page ? `/teacher/unit/${unitId}/${page}` : `/teacher/unit/${unitId}`;
}

export function paperHref(id: string, kind: "paper" | "key" = "paper") {
  const query = `?id=${encodeURIComponent(id)}`;
  return kind === "key" ? `/teacher/paper/key${query}` : `/teacher/paper${query}`;
}

export function prepareHref(unitId: string, editId?: string) {
  const base = `/teacher/unit/${unitId}/prepare`;
  return editId ? `${base}?edit=${encodeURIComponent(editId)}` : base;
}

// 바로 평가지: 저장하지 않고 단원과 묶음 번호만으로 같은 평가지를 다시 만든다.
// 단원이 여러 개면 units=a,b,c 로 통합 평가지를 만든다.
export function quickPaperHref(
  unitIds: string | string[],
  set: string,
  kind: "paper" | "key" = "paper",
) {
  const ids = typeof unitIds === "string" ? [unitIds] : unitIds;
  const unitQuery =
    ids.length === 1
      ? `unit=${encodeURIComponent(ids[0])}`
      : `units=${ids.map(encodeURIComponent).join(",")}`;
  const query = `?${unitQuery}&set=${encodeURIComponent(set)}`;
  return kind === "key" ? `/teacher/paper/key${query}` : `/teacher/paper${query}`;
}

export function newQuickSet() {
  return Math.random().toString(36).slice(2, 7);
}

// 학생 학습 화면: 단원 지도, 스테이지(stage), 단원 평가(exam), 틀린 문제 다시 풀기(retry)
export function learnHref(
  unitId: string,
  options: { stage?: number; exam?: boolean; retry?: string[] } = {},
) {
  const base = `/unit/${unitId}/learn`;
  if (options.stage) return `${base}?stage=${options.stage}`;
  if (options.exam) return `${base}?exam=1`;
  if (options.retry?.length) return `${base}?retry=${options.retry.map(encodeURIComponent).join(",")}`;
  return base;
}
