// 문항에 붙이는 도식 그림. 그림이 답을 대신 알려 주지 않는 문항에만 붙인다.
export type FigureKey =
  | "compass"
  | "contour"
  | "scale-bar"
  | "globe-grid"
  | "pyramids"
  | "town-map"
  | "scale-compare"
  | "seoul-temp";

const FIGURE_OF: Record<string, FigureKey> = {
  "g4-05-q01": "compass",
  "g4-05-q17": "compass",
  "g4-05-q14": "contour",
  "g4-05-q11": "scale-bar",
  "g4-05-q21": "scale-compare",
  "g4-05-q23": "town-map",
  "g5-02-q10": "seoul-temp",
  "g6-09-q02": "globe-grid",
  "g6-09-q11": "globe-grid",
  "g6-12-q11": "pyramids",
};

export function figureOf(questionId: string): FigureKey | undefined {
  return FIGURE_OF[questionId];
}

export function hasFigure(questionId: string) {
  return questionId in FIGURE_OF;
}
