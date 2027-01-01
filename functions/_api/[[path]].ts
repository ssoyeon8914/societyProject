// Cloudflare Pages Functions: /_api/* 요청만 받는다. 내용은 server/api.ts에 있다.
import { handleApi } from "../../server/api";
import type { Env } from "../../server/util";

export const onRequest = ({ request, env }: { request: Request; env: Env }) => handleApi(request, env);
