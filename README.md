# 사회 탐험 · 초등 사회

2022 개정 교육과정 초등 사회(3~6학년, 22개 단원)를 학생은 **스테이지와 단원 평가**로 공부하고, 선생님은 **평가지·정답지**를 만들어 인쇄하는 웹 앱입니다.

문항은 교육부 고시 성취기준을 바탕으로 새로 작성한 학습용 자료이며, 특정 검정 교과서 본문을 옮기지 않았습니다.

- 운영 주소: https://society-project.pages.dev
- 서버·DB·로그인 없음. 기록은 모두 그 기기의 브라우저(localStorage·sessionStorage)에만 저장

## 화면 구성

| 구분 | 주소 | 내용 |
|---|---|---|
| 학생 홈 | `/` | 학년 기억, "오늘의 탐험" 한 번으로 시작, 이어 풀기, 단원 목록, 하단 탭 |
| 단원 학습 | `/unit/[단원]/learn` | 단원 지도(스테이지 잠금·문제 수·난이도·평가 제한 시간), 대화형 스테이지(힌트·읽어 주기·칸 진행 막대), 단원 평가(이어 풀기·제한 시간), 틀린 문제 다시 풀기 |
| 오답 노트 | `/review` | 단원별 다시 볼 문제 |
| 나의 성장 | `/me` | 레벨, 단원별 숙달도, 최근 기록 10개, 배지, 별명 프로필, 화면 스타일(밝게·차분하게), 홈 화면에 설치, 기록 코드 옮기기 |
| 교사 화면 | `/teacher/...` | 학년·단원, 문항 은행, 바로 평가지·통합 평가지·문항 골라 만들기, 정답지, 저장한 평가지 |

- **교사 화면 입장 코드:** 코드 값은 저장소에 적지 않고 선생님들에게 따로 알립니다. 브라우저를 닫으면 다시 잠깁니다. 바꾸려면 새 코드의 SHA-256 값(`printf '새코드' | shasum -a 256`)을 Cloudflare Pages 환경 변수 `NEXT_PUBLIC_TEACHER_CODE_SHA256`에 넣고 다시 배포합니다. 정적 사이트라 브라우저에서 확인하는 "문" 수준이며 보안 잠금은 아닙니다.
- **홈 화면 설치·오프라인:** `src/app/manifest.ts`(앱 정보)와 `public/sw.js`(서비스 워커)가 학생 화면을 미리 저장해 인터넷이 끊겨도 열립니다. 서비스 워커는 배포 빌드에서만 등록됩니다. 화면을 크게 바꾼 뒤 옛 화면이 남으면 `sw.js`의 `CACHE` 이름을 올립니다.
- **단원 평가 제한 시간:** 없음·10·15·20분 중 고릅니다. 화면을 보고 있는 동안만 시간이 가고, 0이 되면 안 푼 문제는 틀린 것으로 보고 채점합니다.
- **예전 주소:** `/grade`, `/paper`, `/saved`, `/unit/[단원]`, `/study` 등은 `public/_redirects`로 새 주소에 연결합니다.

## 개발

필요 환경: Node.js 22

```bash
npm install
npm run dev        # http://localhost:43127
```

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 정적 빌드(`out/` 생성) |
| `npm run preview` | 빌드한 `out/`을 http://localhost:43128 로 띄워 보기(`.html` 생략 주소·`_redirects` 규칙 반영) |
| `npm run lint` | ESLint |
| `npm run typecheck` | 라우트 타입 생성(`next typegen`) 후 `tsc --noEmit` |
| `npm test` | vitest 단위 테스트(채점, 성장 기록·최근 기록·잠금·테마, 레벨·배지·기록 코드, 오늘의 탐험, 이어 풀기, 프로필, 읽어 주기, 문항·힌트·그림 데이터 점검)와 화면 테스트(jsdom: 진행 막대, 문항 그림, 교사 입장 코드) |

## 배포와 CI

- **배포:** Cloudflare Pages가 GitHub `main`에 push되면 자동으로 빌드(`npm run build`)해 `out/`을 올립니다.
- **CI:** GitHub Actions(`.github/workflows/ci.yml`)가 push·PR마다 린트(경고 0) → 타입 검사 → 테스트 → 빌드를 확인합니다. CI는 배포를 막지 않으므로, 실패하면 바로 고칩니다.
- **빌드 실패 시:** Cloudflare 빌드가 일시적으로 실패하면 대시보드의 "Retry deployment"로 다시 돌립니다.

## 코드 구조

| 위치 | 내용 |
|---|---|
| `src/app/` | 페이지(학생 `/`, `/me`, `/review`, `/unit/[단원]/learn`, 교사 `/teacher/...`) |
| `src/components/learn/` | 학생 화면(홈, 지도, 스테이지, 단원 평가, 나의 성장, 프로필, 읽어 주기) |
| `src/components/` | 교사 화면(평가지, 평가지 만들기, 입장 코드 문) |
| `src/data/` | 단원·성취기준, 문항(단원당 20), 오답 보기별 힌트, 학생용 성취기준 이름 |
| `src/lib/progress.ts` | 성장 기록(숙달도·별·오답 노트·단원 평가·잠금·설정) |
| `src/lib/growth.ts` | 레벨·배지·오늘의 탐험·기록 코드 |
| `src/lib/profiles.ts`, `stage-run.ts` | 별명 프로필, 스테이지 이어 풀기 |
| `src/lib/speech.ts` | 읽어 주기 문장 변환 |
| `src/lib/teacher-access.ts` | 교사 입장 코드 확인 |
| `src/lib/pwa.ts`, `public/sw.js` | 홈 화면 설치 안내, 오프라인 저장 |
| `src/data/figures.ts`, `src/components/question-figure.tsx` | 지리 문항 그림(방위표, 등고선, 축척, 마을 지도, 기온 그래프 등) |
| `scripts/serve-out.mjs` | 빌드 결과 미리 보기 서버 |

범위와 단원 목록 같은 초기 기획은 [작업계획서.md](./작업계획서.md)에 있습니다. 문서가 쓰인 뒤로 구조가 많이 바뀌어서, 현재 구조는 이 README를 기준으로 봅니다.
