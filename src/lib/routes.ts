export function paperHref(id: string, kind: "paper" | "key" = "paper") {
  const query = `?id=${encodeURIComponent(id)}`;
  return kind === "key" ? `/paper/key${query}` : `/paper${query}`;
}

export function prepareHref(unitId: string, editId?: string) {
  const base = `/unit/${unitId}/prepare`;
  return editId ? `${base}?edit=${encodeURIComponent(editId)}` : base;
}

// 바로 평가지: 저장하지 않고 단원과 묶음 번호만으로 같은 평가지를 다시 만든다.
export function quickPaperHref(
  unitId: string,
  set: string,
  kind: "paper" | "key" = "paper",
) {
  const query = `?unit=${encodeURIComponent(unitId)}&set=${encodeURIComponent(set)}`;
  return kind === "key" ? `/paper/key${query}` : `/paper${query}`;
}

export function newQuickSet() {
  return Math.random().toString(36).slice(2, 7);
}
