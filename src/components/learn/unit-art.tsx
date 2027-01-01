import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// 단원 그림 22장. 바탕색은 unit-theme.ts의 fill과 같다. 장식이라 화면 읽기에서는 건너뛴다.
// 잘려서 보일 수 있으므로(slice) 중요한 모양은 가운데에 둔다.

function Tree({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <rect x={x - 1} y={y} width="2" height="8" fill="#7a5236" />
      <circle cx={x} cy={y - 2} r={r} fill="#3f9a63" />
    </>
  );
}

function House({ x, y, w, h, wall, roof }: { x: number; y: number; w: number; h: number; wall: string; roof: string }) {
  return (
    <>
      <path d={`M${x} ${y}h${w}v${h}h-${w}z`} fill={wall} />
      <path d={`M${x - 3} ${y}L${x + w / 2} ${y - h * 0.6}L${x + w + 3} ${y}z`} fill={roof} />
      <rect x={x + w / 2 - 2.5} y={y + h - 8} width="5" height="8" fill="#5b4636" />
    </>
  );
}

const SCENES: Record<string, ReactNode> = {
  "g3-01": (
    <>
      <rect width="160" height="100" fill="#ffb592" />
      <circle cx="132" cy="20" r="10" fill="#fff0c9" />
      <path d="M0 72h160v28H0z" fill="#9fd3a8" />
      <path d="M0 84h160v10H0z" fill="#8b93a1" />
      <path d="M6 89h14M34 89h14M62 89h14M90 89h14M118 89h14M146 89h14" stroke="#fff" strokeWidth="2" />
      <House x={16} y={50} w={28} h={26} wall="#fff" roof="#d1492f" />
      <House x={56} y={44} w={32} h={32} wall="#fff2cf" roof="#4f86c6" />
      <path d="M100 76V46h16" fill="none" stroke="#5a46a8" strokeWidth="3" />
      <path d="M114 44h12v5h-12z" fill="#5a46a8" />
      <path d="M104 46c12 4 14 26 32 28" fill="none" stroke="#d1492f" strokeWidth="6" />
      <path d="M116 50v26" stroke="#5a46a8" strokeWidth="3" />
      <Tree x={48} y={66} r={6} />
      <Tree x={148} y={64} r={8} />
    </>
  ),
  "g3-02": (
    <>
      <rect width="160" height="100" fill="#a9d8f0" />
      <path d="M0 78h160v22H0z" fill="#c99a6b" />
      <path d="M0 78h160v4H0z" fill="#b0814f" />
      <path d="M26 22h36v56H26z" fill="#8a5a3a" />
      <path d="M22 18h44v7H22z" fill="#6e452b" />
      <circle cx="44" cy="40" r="13" fill="#fff8e6" />
      <path d="M44 32v8l6 4" fill="none" stroke="#1c2536" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M34 57h20v17H34z" fill="#5d3a24" />
      <path d="M44 57v9" stroke="#ffd24a" strokeWidth="2" />
      <circle cx="44" cy="68" r="4" fill="#ffd24a" />
      <path d="M84 40h18v6c12 5 14 24 2 32H82c-12-8-10-27 2-32z" fill="#f2f6ee" />
      <path d="M82 38h22v5H82z" fill="#dfe8dc" />
      <path d="M76 58q8-6 17 0t17 0" fill="none" stroke="#4f86c6" strokeWidth="3" />
      <path d="M120 46h24v32h-24z" fill="#fff" />
      <path d="M123 49h18v20h-18z" fill="#d9cbb2" />
      <circle cx="132" cy="56" r="4" fill="#8a6f52" />
      <path d="M125 69c0-10 14-10 14 0z" fill="#8a6f52" />
    </>
  ),
  "g3-03": (
    <>
      <rect width="160" height="100" fill="#ffe08a" />
      <path d="M16 14h34a5 5 0 015 5v12a5 5 0 01-5 5H36l-7 7v-7H16a5 5 0 01-5-5V19a5 5 0 015-5z" fill="#fff" />
      <path d="M20 21h26M20 28h17" stroke="#4f86c6" strokeWidth="3" strokeLinecap="round" />
      <path d="M108 10h34a5 5 0 015 5v12a5 5 0 01-5 5h-9l-7 7v-7h-18a5 5 0 01-5-5V15a5 5 0 015-5z" fill="#fff" />
      <path d="M125 27c-12-8-6-15 0-9 6-6 12 1 0 9z" fill="#d1492f" />
      <path d="M25 100c0-34 30-34 30 0z" fill="#4f86c6" />
      <circle cx="40" cy="58" r="11" fill="#f3c6a5" />
      <path d="M28 58c-1-18 25-18 24 0-5-6-18-7-24 0z" fill="#2b2f3a" />
      <path d="M65 100c0-34 30-34 30 0z" fill="#d1492f" />
      <circle cx="80" cy="58" r="11" fill="#f6d3b8" />
      <path d="M68 58c-1-18 25-18 24 0-5-6-18-7-24 0z" fill="#8a5a3a" />
      <path d="M105 100c0-34 30-34 30 0z" fill="#3f8f6a" />
      <circle cx="120" cy="58" r="11" fill="#a8714d" />
      <path d="M108 58c-1-18 25-18 24 0-5-6-18-7-24 0z" fill="#1c2536" />
    </>
  ),
  "g3-04": (
    <>
      <rect width="160" height="100" fill="#cfc3f5" />
      <path d="M0 78h80v22H0z" fill="#d9c59a" />
      <path d="M80 78h80v22H80z" fill="#9aa3b8" />
      <path d="M18 54h44v26H18z" fill="#f2e3c2" />
      <path d="M8 56c4-26 60-26 64 0z" fill="#c8963e" />
      <path d="M16 50q24-14 48 0M22 42q18-9 36 0" fill="none" stroke="#a87729" strokeWidth="2" />
      <path d="M34 60h12v20H34z" fill="#8a5a3a" />
      <path d="M92 24h24v56H92z" fill="#fff" />
      <path d="M122 36h24v44h-24z" fill="#5a46a8" />
      <path d="M96 30h6v6h-6zM106 30h6v6h-6zM96 42h6v6h-6zM106 42h6v6h-6zM96 54h6v6h-6zM106 54h6v6h-6zM96 66h6v6h-6zM106 66h6v6h-6z" fill="#7fb7dc" />
      <path d="M126 42h6v6h-6zM136 42h6v6h-6zM126 54h6v6h-6zM136 54h6v6h-6zM126 66h6v6h-6zM136 66h6v6h-6z" fill="#ffe9a8" />
      <path d="M80 10v90" stroke="#fff" strokeWidth="2.5" strokeDasharray="6 5" />
      <Tree x={74} y={72} r={5} />
    </>
  ),
  "g4-05": (
    <>
      <rect width="160" height="100" fill="#ffb592" />
      <circle cx="26" cy="20" r="28" fill="#ffc7aa" />
      <path d="M34 30l30-10 32 10 30-10v56l-30 10-32-10-30 10z" fill="#fff" />
      <path d="M34 30l30-10v56l-30 10zM96 30l30-10v56l-30 10z" fill="#f2f6ee" />
      <path d="M34 62q16-14 30-8t32-4 30-8v34l-30 10-32-10-30 10z" fill="#bfe0c0" />
      <path d="M34 50q18 2 30-6t32 6 30-14" fill="none" stroke="#7fc0e0" strokeWidth="5" />
      <path d="M46 74C60 58 76 72 104 44" fill="none" stroke="#e0552f" strokeWidth="2.500" strokeDasharray="5 4" />
      <path d="M104 46c-9-10-8-20 0-20s9 10 0 20z" fill="#d93b2b" />
      <circle cx="104" cy="33" r="3" fill="#fff" />
      <path d="M64 20v56M96 30v56" stroke="#d8dfd2" />
    </>
  ),
  "g4-06": (
    <>
      <rect width="160" height="100" fill="#a9d8f0" />
      <circle cx="118" cy="24" r="11" fill="#ffe28a" />
      <path d="M-5 74Q30 46 70 66T165 56v50H-5z" fill="#8cc79b" />
      <path d="M-5 84Q60 68 165 80v24H-5z" fill="#5fae78" />
      <path d="M62 84c5-20 7-32 7-48h22c0 16 2 28 7 48z" fill="#f5ecd8" />
      <path d="M80 36h11c0 16 2 28 7 48H80z" fill="#e3d5b6" />
      <path d="M65 30h30v6H65zM59 84h42v5H59z" fill="#cbb98f" />
      <path d="M69 46h22M68 56h25M66 66h29M64 75h33" stroke="#cbb98f" strokeWidth="1.500" />
      <rect x="75" y="50" width="10" height="10" fill="#5b4a33" />
      <Tree x={38} y={76} r={8} />
      <Tree x={122} y={74} r={7} />
      <Tree x={134} y={78} r={5} />
    </>
  ),
  "g4-07": (
    <>
      <rect width="160" height="100" fill="#ffe08a" />
      <path d="M0 64h160v36H0z" fill="#4f9fc4" />
      <path d="M0 58h54v16H0z" fill="#8a7a66" />
      <path d="M14 20h4v38h-4zM14 20h38v4H14zM44 24h2v14h-2z" fill="#d9653b" />
      <path d="M38 38h14v9H38z" fill="#3f8f6a" />
      <path d="M60 62h72l-10 20H70z" fill="#d1492f" />
      <path d="M60 62h72l-2.500 5h-67z" fill="#fff" />
      <path d="M72 48h15v14H72zM88 48h15v14H88z" fill="#3f8f6a" />
      <path d="M80 34h15v14H80z" fill="#f2f2f2" />
      <path d="M106 40h14v22h-14z" fill="#fff" />
      <path d="M109 44h8v5h-8z" fill="#4f9fc4" />
      <path d="M0 88q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="#d6eef7" strokeWidth="2" fill="none" />
    </>
  ),
  "g4-08": (
    <>
      <rect width="160" height="100" fill="#cfc3f5" />
      <path d="M0 82h160v18H0z" fill="#a795e0" />
      <path d="M48 50h64v36H48z" fill="#fff" />
      <path d="M80 50h32v36H80z" fill="#efeafc" />
      <path d="M44 43h72v9H44z" fill="#5a46a8" />
      <path d="M66 46h28v3H66z" fill="#2c2160" />
      <path d="M68 14h24v32H68z" fill="#fff" stroke="#d9d0f6" />
      <circle cx="80" cy="27" r="7" fill="none" stroke="#d1492f" strokeWidth="2.500" />
      <path d="M73 39h14" stroke="#b9add9" strokeWidth="2" />
      <circle cx="80" cy="68" r="9" fill="#5a46a8" />
      <path d="M76 68l3 3 5-6" stroke="#fff" strokeWidth="2" fill="none" />
      <circle cx="28" cy="60" r="7" fill="#f3c6a5" />
      <path d="M17 84c0-22 22-22 22 0z" fill="#f2b632" />
      <circle cx="132" cy="60" r="7" fill="#c98f6b" />
      <path d="M121 84c0-22 22-22 22 0z" fill="#3f8f6a" />
    </>
  ),
  "g4-09": (
    <>
      <rect width="160" height="100" fill="#bdebd0" />
      <path d="M0 76h160v24H0z" fill="#82cfa0" />
      <House x={18} y={58} w={24} h={22} wall="#fff" roof="#e0704a" />
      <House x={116} y={56} w={26} h={24} wall="#fff2cf" roof="#4f86c6" />
      <Tree x={50} y={70} r={6} />
      <Tree x={108} y={72} r={5} />
      <path d="M64 44l32-18v44L64 56z" fill="#fff" />
      <path d="M54 42h12v16H54z" fill="#d1492f" />
      <path d="M96 24h5v48h-5z" fill="#d1492f" />
      <path d="M62 58h9l5 20h-9z" fill="#8f2f1e" />
      <path d="M107 36l8-5M109 48h9M107 60l8 5" stroke="#1f5c3d" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  "g4-10": (
    <>
      <rect width="160" height="100" fill="#fbd0d9" />
      <circle cx="36" cy="26" r="10" fill="#fff3d6" />
      <path d="M-10 84L36 32l26 30 18-20 40 42z" fill="#6fa98a" />
      <path d="M36 32l13 15-7 5-6-5-8 6-5-6z" fill="#fff" />
      <path d="M0 78h160v22H0z" fill="#f4e6c8" />
      <path d="M88 46h15v40H88zM122 52h16v34h-16z" fill="#7a68b8" />
      <path d="M104 34h17v52h-17z" fill="#5a4a99" />
      <path d="M108 40h3v4h-3zM114 40h3v4h-3zM108 49h3v4h-3zM114 49h3v4h-3zM108 58h3v4h-3zM114 58h3v4h-3zM92 52h3v4h-3zM97 52h3v4h-3zM92 62h3v4h-3zM126 58h3v4h-3zM132 58h3v4h-3z" fill="#ffe9a8" />
      <House x={24} y={74} w={20} h={14} wall="#fff" roof="#d1492f" />
      <Tree x={58} y={78} r={6} />
    </>
  ),
  "g5-01": (
    <>
      <rect width="160" height="100" fill="#ffb592" />
      <circle cx="124" cy="24" r="12" fill="#fff0c9" />
      <path d="M-10 72L34 24l30 32 22-20 46 36z" fill="#6fa98a" />
      <path d="M34 24l13 14-7 5-6-5-8 6-5-6z" fill="#fff" />
      <path d="M90 62h80v20H90z" fill="#4f9fc4" />
      <path d="M96 70q8-4 16 0t16 0 16 0 16 0" fill="none" stroke="#d6eef7" strokeWidth="2" />
      <path d="M0 82h160v18H0z" fill="#8cc79b" />
      <path d="M0 88h160" stroke="#7a5236" strokeWidth="3" />
      <path d="M18 60h84c14 0 22 10 24 24H18z" fill="#fff" />
      <path d="M18 74h106l2 10H18z" fill="#d1492f" />
      <path d="M26 64h13v8H26zM44 64h13v8H44zM62 64h13v8H62zM80 64h13v8H80z" fill="#4f86c6" />
      <path d="M99 64h6c6 1 10 4 13 8H99z" fill="#1c2536" />
      <circle cx="36" cy="86" r="4" fill="#1c2536" />
      <circle cx="64" cy="86" r="4" fill="#1c2536" />
      <circle cx="96" cy="86" r="4" fill="#1c2536" />
    </>
  ),
  "g5-02": (
    <>
      <rect width="160" height="100" fill="#a9d8f0" />
      <path d="M0 80h160v20H0z" fill="#8cc79b" />
      <path d="M6 80l34-46 34 46z" fill="#5fae78" />
      <path d="M40 34l11 15-6 4-5-4-6 5-5-5z" fill="#fff" />
      <circle cx="84" cy="24" r="11" fill="#ffd24a" />
      <path d="M84 6v4M66 24h4M71 11l3 3M97 11l-3 3" stroke="#ffd24a" strokeWidth="3" strokeLinecap="round" />
      <path d="M86 48a9 9 0 01-1-18 14 14 0 0127-2 10 10 0 013 20z" fill="#fff" />
      <path d="M90 54l-3 8M101 54l-3 8M112 54l-3 8" stroke="#4f86c6" strokeWidth="3" strokeLinecap="round" />
      <path d="M128 26a7 7 0 0114 0v36a11 11 0 11-14 0z" fill="#fff" />
      <circle cx="135" cy="70" r="7" fill="#d1492f" />
      <path d="M135 38v30" stroke="#d1492f" strokeWidth="5" strokeLinecap="round" />
      <path d="M145 32h6M145 41h6M145 50h6" stroke="#1c2536" strokeWidth="2" />
      <Tree x={84} y={76} r={6} />
      <Tree x={100} y={80} r={5} />
    </>
  ),
  "g5-03": (
    <>
      <rect width="160" height="100" fill="#ffe08a" />
      <path d="M0 82h160v18H0z" fill="#e9b94d" />
      <path d="M77 20h6v56h-6z" fill="#8a5a3a" />
      <path d="M60 76h40v7H60z" fill="#6e452b" />
      <circle cx="80" cy="18" r="5" fill="#d1492f" />
      <path d="M40 30q40-14 80 0" fill="none" stroke="#8a5a3a" strokeWidth="5" strokeLinecap="round" />
      <path d="M40 30L28 56h24zM120 30l-12 26h24z" fill="none" stroke="#8a5a3a" strokeWidth="2" />
      <path d="M24 56h32c-2 14-30 14-32 0zM104 56h32c-2 14-30 14-32 0z" fill="#5a46a8" />
      <circle cx="40" cy="50" r="6" fill="#f3c6a5" />
      <path d="M31 57c0-5 18-5 18 0z" fill="#3f8f6a" />
      <circle cx="120" cy="50" r="6" fill="#a8714d" />
      <path d="M111 57c0-5 18-5 18 0z" fill="#d1492f" />
    </>
  ),
  "g5-04": (
    <>
      <rect width="160" height="100" fill="#cfc3f5" />
      <path d="M0 78h160v22H0z" fill="#9cc79a" />
      <circle cx="132" cy="20" r="9" fill="#fff3d6" />
      <path d="M26 48h12l3 32H22zM66 48h12l4 32H63z" fill="#8b8f9e" />
      <path d="M8 40c10-10 74-12 88-2 4 6-4 12-10 12H16c-6 0-12-4-8-10z" fill="#a9adbb" />
      <path d="M16 50h70c6 0 13-5 11-11-20 7-66 8-90 1-3 6 3 10 9 10z" fill="#8b8f9e" />
      <path d="M106 46h36l-16 42h-4z" fill="#c98a55" />
      <path d="M103 42h42v6h-42z" fill="#a86c3b" />
      <path d="M110 54l4 4 4-4 4 4 4-4 4 4 4-4 3 3M114 64l4 4 4-4 4 4 4-4 3 3M118 74l3 3 3-3 3 3" fill="none" stroke="#7d4b25" strokeWidth="2" />
    </>
  ),
  "g5-05": (
    <>
      <rect width="160" height="100" fill="#bdebd0" />
      <path d="M0 80h160v20H0z" fill="#e6d6ae" />
      <path d="M28 62h104v20H28z" fill="#b9bcc6" />
      <path d="M66 82V72a14 14 0 0128 0v10z" fill="#5d3a24" />
      <path d="M28 69h36M96 69h36M28 76h34M98 76h34" stroke="#9a9eab" strokeWidth="1.5" />
      <path d="M40 42h80v20H40z" fill="#f2e3c2" />
      <path d="M44 42h5v20h-5zM62 42h5v20h-5zM78 42h5v20h-5zM94 42h5v20h-5zM111 42h5v20h-5z" fill="#d1492f" />
      <path d="M40 58h80v4H40z" fill="#3f8f6a" />
      <path d="M22 42q16-4 24-18h68q8 14 24 18z" fill="#4a5466" />
      <path d="M44 21h72v5H44z" fill="#2f3747" />
      <path d="M58 28l-10 13M72 28l-5 13M88 28l5 13M102 28l10 13" stroke="#6b7488" strokeWidth="2" />
      <Tree x={14} y={72} r={8} />
      <Tree x={147} y={72} r={8} />
    </>
  ),
  "g5-06": (
    <>
      <rect width="160" height="100" fill="#fbd0d9" />
      <path d="M0 80h160v20H0z" fill="#8cc79b" />
      <path d="M54 28h52v54H54z" fill="#d8d3c8" />
      <path d="M50 22h60v8H50zM52 42h56v4H52z" fill="#bdb6a7" />
      <path d="M68 82V62a12 12 0 0124 0v20z" fill="#fbd0d9" />
      <path d="M68 80h24v4H68z" fill="#e6d6ae" />
      <path d="M70 33h20v7H70z" fill="#8b8474" />
      <path d="M54 54h11M54 64h11M54 73h11M95 54h11M95 64h11M95 73h11" stroke="#bdb6a7" strokeWidth="2" />
      <path d="M26 80V54M134 80V58" stroke="#3f8f6a" strokeWidth="3" />
      <path d="M26 72l-9-6M134 74l9-6" stroke="#3f8f6a" strokeWidth="3" strokeLinecap="round" />
      <g fill="#fff">
      <circle cx="26" cy="41" r="6" />
      <circle cx="34" cy="47" r="6" />
      <circle cx="31" cy="56" r="6" />
      <circle cx="21" cy="56" r="6" />
      <circle cx="18" cy="47" r="6" />
      <circle cx="134" cy="46" r="5" />
      <circle cx="141" cy="51" r="5" />
      <circle cx="138" cy="59" r="5" />
      <circle cx="130" cy="59" r="5" />
      <circle cx="127" cy="51" r="5" />
      </g>
      <circle cx="26" cy="49" r="5" fill="#d1492f" />
      <circle cx="134" cy="53" r="4" fill="#d1492f" />
    </>
  ),
  "g6-07": (
    <>
      <rect width="160" height="100" fill="#ffb592" />
      <path d="M0 82h160v18H0z" fill="#8cc79b" />
      <path d="M92 50l16-10v10l16-10v10l16-10v42H92z" fill="#8795ab" />
      <path d="M98 20h9v30h-9z" fill="#d1492f" />
      <path d="M98 27h9v5h-9z" fill="#fff" />
      <path d="M98 60h8v8h-8zM112 60h8v8h-8zM126 60h8v8h-8z" fill="#ffe9a8" />
      <path d="M104 15c4-8 12-6 12-1 7-3 12 4 7 7h-16z" fill="#fff" opacity=".8" />
      <path d="M14 46c12 2 20-2 24-10 4-10 14-12 20-6l9 2-8 5c0 16-14 26-30 24l-12 7 3-11c-5-3-7-7-6-11z" fill="#fff" />
      <path d="M34 46c-2-16-10-24-20-28 0 14 6 26 20 28z" fill="#e6ebf2" />
      <circle cx="55" cy="34" r="1.8" fill="#1c2536" />
      <path d="M62 40q7 6 10 14" fill="none" stroke="#3f8f6a" strokeWidth="2" />
      <path d="M66 42c5-3 8-1 8 2-4 1-7 1-8-2zM68 50c-5-1-7 2-6 5 4 0 6-2 6-5z" fill="#3f8f6a" />
    </>
  ),
  "g6-08": (
    <>
      <rect width="160" height="100" fill="#a9d8f0" />
      <path d="M0 82h160v18H0z" fill="#8cc79b" />
      <path d="M52 34c2-22 54-22 56 0z" fill="#4fa0a0" />
      <path d="M48 33h64v6H48z" fill="#3b8585" />
      <path d="M26 39h108v8H26z" fill="#e9edf2" />
      <path d="M30 47h100v32H30z" fill="#cdd5df" />
      <path d="M34 47h7v32h-7zM50 47h7v32h-7zM66 47h7v32h-7zM87 47h7v32h-7zM103 47h7v32h-7zM119 47h7v32h-7z" fill="#fff" />
      <path d="M22 79h116v6H22z" fill="#e9edf2" />
      <path d="M75 85h10l10 15H65z" fill="#e6d6ae" />
      <circle cx="30" cy="82" r="5" fill="#f3c6a5" />
      <path d="M21 100c0-17 18-17 18 0z" fill="#d1492f" />
      <circle cx="50" cy="84" r="5" fill="#a8714d" />
      <path d="M41 102c0-17 18-17 18 0z" fill="#ffd24a" />
      <circle cx="112" cy="84" r="5" fill="#f3c6a5" />
      <path d="M103 102c0-17 18-17 18 0z" fill="#5a46a8" />
      <circle cx="132" cy="82" r="5" fill="#f6d3b8" />
      <path d="M123 100c0-17 18-17 18 0z" fill="#3f8f6a" />
    </>
  ),
  "g6-09": (
    <>
      <rect width="160" height="100" fill="#ffe08a" />
      <path d="M0 84h160v16H0z" fill="#c99a6b" />
      <path d="M58 82h44v6H58zM77 70h6v14h-6z" fill="#6e452b" />
      <path d="M100 14a38 38 0 01-14 62" fill="none" stroke="#8a5a3a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="78" cy="42" r="30" fill="#4f9fc4" />
      <path d="M58 24c8-10 20-10 24-6-2 6-8 6-10 12-4 4-10 4-16 2zM86 32c6-6 14-4 18 0 4 8 4 14 2 18-8 2-10-4-16-6-4-4-6-8-4-12zM64 46c8-2 14 4 12 10-2 6-6 12-10 12-6-6-8-14-2-22z" fill="#7cc48d" />
      <path d="M12 62h34v22H12z" fill="#d1492f" />
      <path d="M16 62h3v22h-3z" fill="#fff" />
      <path d="M118 52v32" stroke="#6e452b" strokeWidth="2.5" />
      <path d="M118 52h26l-6 8 6 8h-26z" fill="#5a46a8" />
    </>
  ),
  "g6-10": (
    <>
      <rect width="160" height="100" fill="#cfc3f5" />
      <circle cx="26" cy="22" r="10" fill="#ffd24a" />
      <path d="M84 84l26-58 14 20 10-12 36 50z" fill="#8fb7d6" />
      <path d="M110 26l14 20-8 6-7-6-8 7-4-2zM134 34l12 17-7 4-6-5-6 3-3-5z" fill="#fff" />
      <path d="M-4 72q36-22 76 2t92 4v24H-4z" fill="#f0c56c" />
      <path d="M-4 84q50-14 90 2t80 0v18H-4z" fill="#e2ab45" />
      <path d="M40 82V48M40 68H29V56M40 62h11V50" fill="none" stroke="#3f8f6a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 88q3-16-2-30" fill="none" stroke="#8a5a3a" strokeWidth="4" />
      <path d="M82 58c-14-8-20 0-20 6 8-4 14-4 20-6zM82 58c12-10 20-2 20 5-8-4-14-3-20-5zM82 58c-6-12-16-10-19-6 8 0 12 3 19 6zM82 58c4-13 15-12 18-7-8 0-12 3-18 7z" fill="#3f8f6a" />
    </>
  ),
  "g6-11": (
    <>
      <rect width="160" height="100" fill="#bdebd0" />
      <path d="M0 82h160v18H0z" fill="#82cfa0" />
      <path d="M14 62h34v20H14z" fill="#d1492f" />
      <path d="M50 62h34v20H50z" fill="#4f86c6" />
      <path d="M32 42h34v20H32z" fill="#f2b632" />
      <path d="M20 65v14M27 65v14M34 65v14M41 65v14M56 65v14M63 65v14M70 65v14M77 65v14M38 45v14M45 45v14M52 45v14M59 45v14" stroke="#00000030" strokeWidth="2" />
      <path d="M74 30l58-14c8-2 14 2 12 6-2 5-8 6-14 8l-50 11z" fill="#fff" />
      <path d="M74 30l-8-12h7l11 10zM100 30l-6 26h8l18-31z" fill="#8795ab" />
      <path d="M98 26l-14-14h8l22 10z" fill="#8795ab" />
      <path d="M132 19l8-1c2 2 1 4-2 5l-6 1z" fill="#1c2536" />
      <ellipse cx="118" cy="82" rx="14" ry="5" fill="#d99a17" />
      <path d="M104 72h28v10h-28z" fill="#d99a17" />
      <ellipse cx="118" cy="72" rx="14" ry="5" fill="#ffd24a" />
      <ellipse cx="138" cy="86" rx="12" ry="4.500" fill="#d99a17" />
      <ellipse cx="138" cy="82" rx="12" ry="4.500" fill="#ffd24a" />
    </>
  ),
  "g6-12": (
    <>
      <rect width="160" height="100" fill="#fbd0d9" />
      <g transform="translate(80 40) rotate(0)">
      <path d="M-9 2c0-20 18-20 18 0z" fill="#d1492f" />
      <circle cx="0" cy="-19" r="7" fill="#f3c6a5" />
      </g>
      <g transform="translate(50 50) rotate(-38)">
      <path d="M-9 2c0-20 18-20 18 0z" fill="#ffd24a" />
      <circle cx="0" cy="-19" r="7" fill="#a8714d" />
      </g>
      <g transform="translate(110 50) rotate(38)">
      <path d="M-9 2c0-20 18-20 18 0z" fill="#5a46a8" />
      <circle cx="0" cy="-19" r="7" fill="#f6d3b8" />
      </g>
      <g transform="translate(30 74) rotate(-62)">
      <path d="M-9 2c0-20 18-20 18 0z" fill="#3f8f6a" />
      <circle cx="0" cy="-19" r="7" fill="#f3c6a5" />
      </g>
      <g transform="translate(130 74) rotate(62)">
      <path d="M-9 2c0-20 18-20 18 0z" fill="#4f86c6" />
      <circle cx="0" cy="-19" r="7" fill="#8a5a3a" />
      </g>
      <circle cx="80" cy="92" r="54" fill="#4f9fc4" />
      <path d="M44 62c10-14 26-18 34-12-2 8-12 8-14 16-6 8-18 8-24 4zM92 56c12-6 24 4 30 14 2 12-4 20-12 20-10-2-10-12-16-16-6-6-6-14-2-18zM62 84c10-2 16 4 14 12l-4 10H60c-4-8-4-16 2-22z" fill="#7cc48d" />
    </>
  ),
};

export function UnitArt({ unitId, className }: { unitId: string; className?: string }) {
  return (
    <div aria-hidden className={cn("overflow-hidden", className)}>
      <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" className="block size-full">
        {SCENES[unitId]}
      </svg>
    </div>
  );
}
