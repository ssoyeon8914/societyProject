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

function TownMap() {
  // 시청을 가운데에 둔 마을 그림(문항의 글과 같은 배치). 방향은 방위표로 읽는다.
  const label = (x: number, y: number, name: string) => (
    <text x={x} y={y} textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} stroke="#fff" strokeWidth="4" paintOrder="stroke">
      {name}
    </text>
  );
  const tree = (x: number, y: number, r: number) => (
    <>
      <rect x={x - 1} y={y} width="2" height="8" fill="#7a5236" />
      <circle cx={x} cy={y - 2} r={r} fill="#3f9a63" />
    </>
  );
  return (
    <svg viewBox="0 0 330 210" role="img" aria-label="그림: 시청을 가운데에 둔 마을. 위쪽에 도서관, 오른쪽에 시장, 아래쪽에 기차역, 왼쪽에 공원이 있고 오른쪽 위에 방위표가 있다">
      {/* 길은 그림 칸이 더 넓거나 높아도 끝까지 이어지게 길게 긋는다. */}
      <path d="M165 -300V510M-500 105H830" stroke="#e1e6ed" strokeWidth="15" />
      <path d="M151 91h28v22h-28z" fill="#ffe7b8" />
      <path d="M148 91l17-13 17 13z" fill="#5a46a8" />
      <rect x="162.5" y="105" width="5" height="8" fill="#5b4636" />
      {label(165, 129, "시청")}
      <path d="M147 26h36v20h-36z" fill="#fff" stroke="#8795ab" />
      <path d="M151 30h4v16h-4zM157 30h4v16h-4zM163 30h4v16h-4z" fill="#d1492f" />
      <path d="M169 30h4v16h-4zM175 30h4v16h-4z" fill="#4f86c6" />
      {label(165, 61, "도서관")}
      <path d="M252 92h42v22h-42z" fill="#ffe7b8" />
      <path d="M267 100h12v14h-12z" fill="#8a5a3a" />
      <path d="M248 84h50v9h-50z" fill="#d1492f" />
      <path d="M256 84h8v9h-8zM272 84h8v9h-8zM288 84h8v9h-8z" fill="#fff" />
      {label(273, 129, "시장")}
      <ellipse cx="56" cy="104" rx="32" ry="16" fill="#9fd3a8" />
      {tree(42, 96, 8)}
      {tree(58, 92, 10)}
      {tree(73, 97, 7)}
      {label(56, 129, "공원")}
      <rect x="141" y="160" width="48" height="20" rx="6" fill="#4f86c6" />
      <path d="M146 164h9v7h-9zM160 164h9v7h-9zM174 164h9v7h-9z" fill="#fff" />
      <path d="M130 184h70" stroke="#6b7280" strokeWidth="2.5" strokeDasharray="6 3" />
      {label(165, 201, "기차역")}
      <g transform="translate(298 36)">
        <circle r="19" fill="#fff" />
        <path d="M0-13L5 0H-5z" fill="#d1492f" />
        <path d="M0 13L5 0H-5z" fill="#8795ab" />
      </g>
      {label(298, 13, "북")}
    </svg>
  );
}

function ScaleCompare() {
  // 같은 크기 종이에 그린 두 지도. 막대 축척의 한 칸(1cm)이 나타내는 거리만 다르다.
  const map = (x: number, label: string, unit: string) => (
    <g key={label}>
      <rect x={x} y="14" width="110" height="96" rx="6" fill={FILL} stroke={INK} strokeWidth="1.6" />
      <text x={x + 55} y="66" textAnchor="middle" fontSize="15" fontWeight="800" fill={INK}>{label}</text>
      <rect x={x + 10} y="90" width="30" height="8" fill={INK} />
      <rect x={x + 40} y="90" width="30" height="8" fill="#fff" stroke={INK} strokeWidth="1.2" />
      <text x={x + 10} y="86" textAnchor="middle" fontSize="9" fill={INK}>0</text>
      <text x={x + 40} y="86" textAnchor="middle" fontSize="9" fill={INK}>{unit}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 260 140" role="img" aria-label="그림: 같은 크기의 가 지도와 나 지도. 가 지도의 막대 축척 한 칸은 100m, 나 지도의 한 칸은 1km">
      {map(12, "가 지도", "100m")}
      {map(138, "나 지도", "1km")}
      <text x="130" y="132" textAnchor="middle" fontSize="11" fill={SUB}>막대 축척 한 칸 = 1cm</text>
    </svg>
  );
}

function SeoulTemp() {
  // 서울의 월평균 기온(평년값을 어림). 문항 글의 1월·8월 값만 숫자로 적는다.
  const temps = [-2, 1, 6, 13, 18, 23, 25, 26, 22, 15, 8, 0];
  const zero = 110;
  const k = 3;
  return (
    <svg viewBox="0 0 280 160" role="img" aria-label="그림: 서울의 월평균 기온 막대그래프. 1월은 약 영하 2도로 가장 낮고, 8월은 약 26도로 가장 높다">
      <line x1="30" y1={zero} x2="270" y2={zero} stroke={INK} strokeWidth="1.2" />
      <text x="24" y={zero + 4} textAnchor="end" fontSize="10" fill={SUB}>0℃</text>
      <line x1="30" y1={zero - 30 * k} x2="270" y2={zero - 30 * k} stroke={LINE} strokeDasharray="3 3" />
      <text x="24" y={zero - 30 * k + 4} textAnchor="end" fontSize="10" fill={SUB}>30℃</text>
      {temps.map((t, i) => {
        const x = 36 + i * 19.5;
        const h = Math.abs(t) * k;
        return (
          <g key={i}>
            <rect x={x} y={t >= 0 ? zero - h : zero} width="13" height={Math.max(h, 1)} fill={t >= 0 ? "#f59e0b" : "#3b82f6"} />
            <text x={x + 6.5} y={zero + (t < 0 ? 20 : 14)} textAnchor="middle" fontSize="9" fill={SUB}>{i + 1}</text>
          </g>
        );
      })}
      <text x={36 + 6.5} y={zero + 34} textAnchor="middle" fontSize="10" fontWeight="700" fill={INK}>-2℃</text>
      <text x={36 + 7 * 19.5 + 6.5} y={zero - 26 * k - 4} textAnchor="middle" fontSize="10" fontWeight="700" fill={INK}>26℃</text>
      <text x="270" y="156" textAnchor="end" fontSize="10" fill={SUB}>(월)</text>
    </svg>
  );
}

const FIGURES: Record<FigureKey, () => React.ReactElement> = {
  compass: Compass,
  contour: Contour,
  "scale-bar": ScaleBar,
  "globe-grid": GlobeGrid,
  pyramids: Pyramids,
  "town-map": TownMap,
  "scale-compare": ScaleCompare,
  "seoul-temp": SeoulTemp,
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
