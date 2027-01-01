// 관리자 계정 관리(Cloudflare Secret USERS). 여기 넣은 계정은 모두 관리자다.
// 일반 계정은 앱의 "나의 성장 → 계정 관리"에서 만든다(배포 불필요).
// 비밀번호 원문은 저장하지 않는다. 해시만 scripts/users.local.json(git 제외)에 둔다.
//
//   node scripts/users.mjs add 아이디       추가하거나 비밀번호를 새로 만든다(한 번만 보인다)
//   node scripts/users.mjs remove 아이디    삭제
//   node scripts/users.mjs list             목록
//   node scripts/users.mjs local            로컬 시험용 .dev.vars를 만든다(boss / local-pass-1234, 실제 계정과 무관)
//   node scripts/users.mjs push             Cloudflare 운영 환경에 반영한다. 다음 배포부터 적용된다
import { spawnSync } from "node:child_process";
import { pbkdf2Sync, randomBytes, randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = import.meta.dirname;
const FILE = join(DIR, "users.local.json");
const SECRET_FLAG = join(DIR, ".session_secret_set");
const PROJECT = "society-project";
const ITERATIONS = 20_000; // server/util.ts와 같은 값
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const users = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
const save = () => writeFileSync(FILE, `${JSON.stringify(users, null, 2)}\n`, { mode: 0o600 });

function hash(password) {
  const salt = randomBytes(16);
  const bits = pbkdf2Sync(password, salt, ITERATIONS, 32, "sha256");
  return `pbkdf2_sha256$${ITERATIONS}$${salt.toString("base64")}$${bits.toString("base64")}`;
}

function secretPut(name, value) {
  const result = spawnSync("npx", ["wrangler", "pages", "secret", "put", name, "--project-name", PROJECT], {
    input: value,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    console.error(`${name}을 올리지 못했어요.\n${result.stdout ?? ""}${result.stderr ?? ""}`);
    process.exit(1);
  }
}

const [command, id] = process.argv.slice(2);
if (command === "add" && /^[a-z0-9._-]{3,32}$/.test(id ?? "")) {
  const password = Array.from({ length: 14 }, () => CHARS[randomInt(CHARS.length)]).join("");
  users[id] = hash(password);
  save();
  console.log(`${id} 비밀번호: ${password}   (다시 볼 수 없어요)\n이제 push 하세요.`);
} else if (command === "remove" && Object.hasOwn(users, id ?? "")) {
  delete users[id];
  save();
  console.log(`삭제: ${id}. 이제 push 하세요.`);
} else if (command === "list") {
  console.log(Object.keys(users).join("\n") || "(관리자 계정 없음)");
} else if (command === "local") {
  const local = JSON.stringify({ boss: hash("local-pass-1234") });
  writeFileSync(join(DIR, "..", ".dev.vars"), `SESSION_SECRET=local-only\nUSERS='${local}'\n`);
  console.log(".dev.vars를 만들었어요. npm run build 뒤 npm run preview:sync 로 실행하세요. (boss / local-pass-1234)");
} else if (command === "push" && Object.keys(users).length > 0) {
  secretPut("USERS", JSON.stringify(users));
  if (!existsSync(SECRET_FLAG)) {
    secretPut("SESSION_SECRET", randomBytes(48).toString("base64url"));
    writeFileSync(SECRET_FLAG, "1\n");
  }
  console.log("반영했어요. 다음 배포부터 적용돼요(Cloudflare에서 최근 배포를 Retry).");
} else {
  console.log("사용법: node scripts/users.mjs add 아이디 | remove 아이디 | list | local | push\n아이디는 영문 소문자·숫자·._- 3~32자");
  process.exit(1);
}
