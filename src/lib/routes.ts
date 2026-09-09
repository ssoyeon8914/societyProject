export function paperHref(id: string, kind: "paper" | "key" = "paper") {
  const query = `?id=${encodeURIComponent(id)}`;
  return kind === "key" ? `/paper/key${query}` : `/paper${query}`;
}
