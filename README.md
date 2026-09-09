# 초등 사회 단원평가 준비실

2022 개정 교육과정 초등 사회(3~6학년) 단원별로 **단원평가를 구성·미리보기·인쇄**하고, 같은 문항으로 **연습 풀이**까지 할 수 있는 웹 앱입니다.

문항은 교육부 고시 성취기준을 바탕으로 새로 작성한 학습용 자료이며, 특정 검정 교과서 본문을 옮기지 않았습니다.

## 할 수 있는 일

- 3~6학년, 학기, 단원 탐색
- 단원별 성취기준과 문항 은행(객관식·OX·단답) 확인
- 문항 선택 또는 성취기준 균형 자동 구성
- 학교명·학년 반·시간·이름란을 넣은 학생용 평가지 / 정답·해설지
- 브라우저에 평가지 저장(이 기기만)
- 학생 연습 풀이 후 바로 채점

## 로컬에서 실행

필요 환경: Node.js 20 이상

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:43127](http://localhost:43127) 을 엽니다.

```bash
npm run build
npm start
```

## Cloudflare Pages 배포

서버 API가 없어서 정적 사이트(`out/`)로 Cloudflare Pages에 올립니다. 프로젝트 이름은 `society-project`입니다.

```bash
npx wrangler login
npm run deploy
```

대시보드 **Workers & Pages**에서 GitHub를 연결할 때:

- 빌드 명령: `npm run build`
- 출력 폴더: `out`

주소는 `https://society-project.pages.dev` 형태입니다.

자세한 범위·단원 목록·화면 흐름은 [작업계획서.md](./작업계획서.md)를 보면 됩니다. 로그인·DB·외부 API는 쓰지 않습니다.
