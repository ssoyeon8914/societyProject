export function paperHref(id: string, kind: "paper" | "key" = "paper") {
  const query = `?id=${encodeURIComponent(id)}`;
  return kind === "key" ? `/paper/key${query}` : `/paper${query}`;
}

export function prepareHref(unitId: string, editId?: string) {
  const base = `/unit/${unitId}/prepare`;
  return editId ? `${base}?edit=${encodeURIComponent(editId)}` : base;
}
