import { figureOf, type FigureKey } from "@/data/figures";

// 지리 문항용 도식 그림(SVG). 학생 화면·교사 문항 은행·인쇄 평가지가 함께 쓴다.
const INK = "#1f2937";
const SUB = "#6b7280";
const LINE = "#9aa3b2";
const FILL = "#eef3ff";

function Compass() {
  return (
    <svg viewBox="0 0 200 170" role="img" aria-label="그림: 동서남북을 나타낸 방위 표시">
      <circle cx="100" cy="88" r="52" fill={FILL} stroke={LINE} strokeWidth="2" />
      <line x1="100" y1="40" x2="100" y2="136" stroke={LINE} strokeWidth="2" />
      <line x1="52" y1="88" x2="148" y2="88" stroke={LINE} strokeWidth="2" />
      <polygon points="100,34 110,80 100,72 90,80" fill={INK} />
      <polygon points="100,142 110,96 100,104 90,96" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <text x="100" y="20" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>북(N)</text>
      <text x="100" y="164" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>남</text>
      <text x="168" y="93" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>동</text>
      <text x="32" y="93" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>서</text>
    </svg>
  );
}

function Contour() {
  // 같은 산을 위에서 본 모습: 왼쪽(가)은 선 간격이 좁고, 오른쪽(나)은 넓다.
  const rings = [
    { cx: 112, rx: 92, ry: 60, h: "100" },
    { cx: 104, rx: 70, ry: 46, h: "200" },
    { cx: 96, rx: 48, ry: 32, h: "300" },
    { cx: 88, rx: 26, ry: 18, h: "400" },
  ];
  return (
    <svg viewBox="0 0 240 160" role="img" aria-label="그림: 등고선. 가 쪽은 선 사이가 좁고 나 쪽은 선 사이가 넓다">
      {rings.map((ring) => (
        <ellipse key={ring.h} cx={ring.cx} cy="80" rx={ring.rx} ry={ring.ry} fill="none" stroke={INK} strokeWidth="1.6" />
      ))}
      {rings.map((ring) => (
        <text key={`t${ring.h}`} x={ring.cx} y={80 - ring.ry + 11} textAnchor="middle" fontSize="9" fill={SUB}>{ring.h}m</text>
      ))}
      <text x="14" y="84" fontSize="16" fontWeight="800" fill={INK}>가</text>
      <text x="212" y="84" fontSize="16" fontWeight="800" fill={INK}>나</text>
    </svg>
  );
}

function ScaleBar() {
  return (
    <svg viewBox="0 0 240 90" role="img" aria-label="그림: 막대 축척. 한 칸은 1cm이고 0, 500m, 1km로 나뉜다">
      <rect x="30" y="30" width="80" height="14" fill={INK} />
      <rect x="110" y="30" width="80" height="14" fill="#fff" stroke={INK} strokeWidth="2" />
      <rect x="30" y="30" width="160" height="14" fill="none" stroke={INK} strokeWidth="2" />
      <text x="30" y="22" textAnchor="middle" fontSize="12" fill={INK}>0</text>
      <text x="110" y="22" textAnchor="middle" fontSize="12" fill={INK}>500m</text>
      <text x="190" y="22" textAnchor="middle" fontSize="12" fill={INK}>1km</text>
      <line x1="30" y1="60" x2="110" y2="60" stroke={SUB} strokeWidth="1.5" />
      <line x1="30" y1="55" x2="30" y2="65" stroke={SUB} strokeWidth="1.5" />
      <line x1="110" y1="55" x2="110" y2="65" stroke={SUB} strokeWidth="1.5" />
      <text x="70" y="80" textAnchor="middle" fontSize="12" fill={SUB}>한 칸 = 1cm</text>
    </svg>
  );
}

function GlobeGrid() {
  return (
    <svg viewBox="0 0 260 200" role="img" aria-label="그림: 지구의 적도와 본초 자오선. 적도 위는 북위, 아래는 남위, 본초 자오선 오른쪽은 동경, 왼쪽은 서경">
      <circle cx="130" cy="100" r="72" fill={FILL} stroke={LINE} strokeWidth="2" />
      {[-42, 42].map((dy) => (
        <ellipse key={dy} cx="130" cy={100 + dy} rx={Math.sqrt(72 * 72 - dy * dy)} ry="8" fill="none" stroke={LINE} strokeWidth="1" strokeDasharray="4 3" />
      ))}
      <ellipse cx="130" cy="100" rx="72" ry="10" fill="none" stroke={INK} strokeWidth="2" />
      <line x1="130" y1="28" x2="130" y2="172" stroke={INK} strokeWidth="2" />
      <text x="112" y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>북극</text>
      <text x="130" y="192" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>남극</text>
      <text x="206" y="104" fontSize="11" fill={INK}>적도 0°</text>
      <text x="136" y="30" fontSize="11" fill={INK}>본초 자오선 0°</text>
      <text x="96" y="66" textAnchor="middle" fontSize="11" fill={SUB}>북위</text>
      <text x="96" y="140" textAnchor="middle" fontSize="11" fill={SUB}>남위</text>
      <text x="170" y="84" textAnchor="middle" fontSize="11" fill={SUB}>동경 →</text>
      <text x="88" y="84" textAnchor="middle" fontSize="11" fill={SUB}>← 서경</text>
    </svg>
  );
}

function Pyramids() {
  // 아래가 어린이, 위가 노인. 막대 길이는 인구 비율을 어림한 모양.
  const bands = 5;
  const ga = [36, 46, 56, 66, 76];
  const na = [62, 70, 70, 56, 40];
  const draw = (widths: number[], cx: number) =>
    widths.map((w, i) => (
      <rect key={`${cx}-${i}`} x={cx - w / 2} y={30 + i * 22} width={w} height="18" fill={FILL} stroke={INK} strokeWidth="1.2" />
    ));
  return (
    <svg viewBox="0 0 280 170" role="img" aria-label="그림: 나이별 인구 구성. 가 나라는 아래가 넓고 위로 갈수록 좁다. 나 나라는 아래가 좁고 가운데와 위가 넓다">
      {draw(ga, 105)}
      {draw(na, 205)}
      <text x="105" y="160" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>가 나라</text>
      <text x="205" y="160" textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>나 나라</text>
      <text x="30" y="44" textAnchor="middle" fontSize="11" fill={SUB}>노인</text>
      <text x="30" y={30 + (bands - 1) * 22 + 14} textAnchor="middle" fontSize="11" fill={SUB}>어린이</text>
      <line x1="30" y1="52" x2="30" y2={30 + (bands - 1) * 22 - 4} stroke={SUB} strokeWidth="1" />
    </svg>
  );
}

const FIGURES: Record<FigureKey, () => React.ReactElement> = {
  compass: Compass,
  contour: Contour,
  "scale-bar": ScaleBar,
  "globe-grid": GlobeGrid,
  pyramids: Pyramids,
};

export function QuestionFigure({ questionId, className }: { questionId: string; className?: string }) {
  const key = figureOf(questionId);
  if (!key) return null;
  const Figure = FIGURES[key];
  return (
    <figure className={className ?? "my-2 w-full max-w-[280px] rounded-xl border border-dashed border-zinc-300 bg-white p-2"}>
      <Figure />
    </figure>
  );
}
