// 정적 빌드(out/)를 배포와 비슷하게 띄워 보는 작은 서버.
// 사용: npm run preview  (먼저 npm run build)  →  http://localhost:43128
// .html 생략 주소, 폴더의 index.html, public/_redirects의 규칙(:이름, *, :splat)을 따른다.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "out");
const port = Number(process.env.PORT ?? process.argv[3] ?? 43128);

if (!existsSync(root)) {
  console.error(`${root} 폴더가 없습니다. 먼저 npm run build 를 실행하세요.`);
  process.exit(1);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

// _redirects 한 줄: "보낼주소 받을주소 [상태]"
const rules = existsSync(join(root, "_redirects"))
  ? readFileSync(join(root, "_redirects"), "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const [from, to, status = "301"] = line.split(/\s+/);
        const names = [];
        const pattern = from
          .split("/")
          .map((part) => {
            if (part === "*") {
              names.push("splat");
              return "(.*)";
            }
            if (part.startsWith(":")) {
              names.push(part.slice(1));
              return "([^/]+)";
            }
            return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          })
          .join("/");
        return { re: new RegExp(`^${pattern}/?$`), names, to, status: Number(status) };
      })
  : [];

function redirectFor(pathname) {
  for (const rule of rules) {
    const match = pathname.match(rule.re);
    if (!match) continue;
    let target = rule.to;
    rule.names.forEach((name, i) => {
      target = target.replaceAll(`:${name}`, match[i + 1] ?? "");
    });
    return { target, status: rule.status };
  }
  return null;
}

function fileFor(pathname) {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const base = join(root, safe);
  if (!base.startsWith(root)) return null;
  for (const candidate of [base, `${base}.html`, join(base, "index.html")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let file = fileFor(url.pathname);
  if (!file) {
    const redirect = redirectFor(url.pathname);
    if (redirect && redirect.status >= 300 && redirect.status < 400) {
      res.writeHead(redirect.status, { Location: redirect.target + url.search });
      res.end();
      return;
    }
    if (redirect) file = fileFor(redirect.target);
  }
  if (!file) {
    const notFound = join(root, "404.html");
    res.writeHead(404, { "Content-Type": TYPES[".html"] });
    res.end(existsSync(notFound) ? readFileSync(notFound) : "Not found");
    return;
  }
  res.writeHead(200, {
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    "Cache-Control": file.endsWith("sw.js") ? "no-cache" : "no-store",
  });
  res.end(readFileSync(file));
}).listen(port, () => {
  console.log(`미리 보기: http://localhost:${port}  (${root})`);
});
