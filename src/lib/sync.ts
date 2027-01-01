"use client";

import { useSyncExternalStore } from "react";
import { CHANGED_EVENT, getAccount, setAccount, type Account } from "@/lib/account";
import {
  cleanProfiles, cleanRecord, MAX_PROFILES, mergeProfiles, mergeRecords, stable, type ProfilesDoc, type RecordDoc,
} from "@/lib/merge";
import { notify } from "@/lib/papers";
import { requestPersist } from "@/lib/persist";
import {
  activeProfileId, newProfileId, readRegistry, registryKey, scopedKey, writeRegistry, type Profile,
} from "@/lib/profiles";
import { parseProgress, PROGRESS_KEY } from "@/lib/progress";
import { fromDoc, toDoc } from "@/lib/record-doc";
import { EXAM_RUN_KEY, RUN_KEY } from "@/lib/stage-run";

// 기기 간 동기화: 받기 → 기기 기록과 합치기 → 달라진 것만 올리기.
// 화면은 늘 기기 저장소만 읽는다. 늘 전체를 비교하므로 못 올린 기록은 다음 번에 저절로 올라간다.
// 로그인하지 않았으면 서버를 부르지 않는다.

const PUSH_DELAY_MS = 20_000;
const RETRY_MS = 60_000; // 서버가 잠깐 거절했을 때(같은 기록을 1초에 두 번 저장 등) 다시 해 보는 간격
const TIMEOUT_MS = 15_000;
const KEEPALIVE_MAX = 60_000; // 브라우저가 앱을 닫은 뒤에도 보내 주는 크기(64KB)보다 조금 작게
const LOGOUT_KEY = "sahoe-logout-pending";
const DEFAULT_NAME = "나";

// ---------- 상태(설정 화면의 카드에 보여 준다) ----------

// login: 다시 로그인해야 함, off: 서버에 동기화 설정이 없음
export type SyncState = "idle" | "syncing" | "ok" | "offline" | "error" | "login" | "off";
let state: SyncState = "idle";
const listeners = new Set<() => void>();

function setState(next: SyncState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function useSyncState() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => "idle" as const,
  );
}

// ---------- 기기 저장소 ----------

// at: 마지막으로 맞춘 시각, asked: 기존 기록을 담을지 물었는지, from: 이 기기 별명 → 담은 별명
type Meta = { at?: number; asked?: boolean; from?: Record<string, string> };
const metaKey = (uid: string) => `sahoe-sync-v1@${uid}`;

export function readMeta(uid: string): Meta {
  try {
    return (JSON.parse(window.localStorage.getItem(metaKey(uid)) ?? "{}") as Meta) ?? {};
  } catch {
    return {};
  }
}

function writeMeta(uid: string, patch: Meta) {
  window.localStorage.setItem(metaKey(uid), JSON.stringify({ ...readMeta(uid), ...patch }));
}

const readDoc = (profileId: string) =>
  toDoc(parseProgress(window.localStorage.getItem(scopedKey(PROGRESS_KEY, profileId)) ?? ""));

function writeDoc(profileId: string, doc: RecordDoc) {
  const key = scopedKey(PROGRESS_KEY, profileId);
  const next = JSON.stringify(fromDoc(doc));
  if (next !== window.localStorage.getItem(key)) window.localStorage.setItem(key, next);
}

function removeProfileData(profileId: string) {
  for (const base of [PROGRESS_KEY, RUN_KEY, EXAM_RUN_KEY]) window.localStorage.removeItem(scopedKey(base, profileId));
}

// 이 계정으로 이 기기를 쓴 적이 없으면 빈 목록
function localProfiles(uid: string): ProfilesDoc {
  if (!window.localStorage.getItem(registryKey(uid))) return cleanProfiles(null);
  const { list, deleted } = readRegistry(uid);
  return cleanProfiles({ profiles: list, deleted });
}

// ---------- 서버 ----------

class SyncError extends Error {
  constructor(readonly state: SyncState, message: string = state) {
    super(message);
  }
}

export async function callApi<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`/_api${path}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal: abort.signal,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    }).catch(() => {
      throw new SyncError(navigator.onLine === false ? "offline" : "error", "인터넷 연결을 확인하고 다시 시도해 주세요.");
    });
    // 서버 코드가 없는 곳(개발 서버)에서는 JSON이 아닌 404 화면이 온다.
    const isJson = (response.headers.get("Content-Type") ?? "").includes("application/json");
    const data = isJson ? await response.json().catch(() => null) : null;
    if (response.ok && data) return data as T;
    const kind: SyncState =
      response.status === 401 || response.status === 409 ? "login" : response.status === 503 || !isJson ? "off" : "error";
    throw new SyncError(kind, data?.error ?? "지금은 동기화를 쓸 수 없어요.");
  } finally {
    clearTimeout(timer);
  }
}

type Remote = { account: Account; profiles: ProfilesDoc; records: Record<string, RecordDoc> };

async function fetchRemote(uid: string): Promise<Remote> {
  const data = await callApi<{ account: Account; records: Record<string, unknown> }>("/sync");
  if (data.account?.uid !== uid) throw new SyncError("login", "로그인한 계정이 바뀌었어요.");
  return {
    account: data.account,
    profiles: cleanProfiles(data),
    records: Object.fromEntries(Object.entries(data.records ?? {}).map(([id, record]) => [id, cleanRecord(record)])),
  };
}

// 받은 기록을 기기 기록과 합쳐 저장하고, 서버에 올릴 것을 돌려준다. 중간에 끊기지 않게 동기 코드로 처리한다.
function applyRemote(uid: string, remote: Remote) {
  const merged = mergeProfiles(remote.profiles, localProfiles(uid));
  if (merged.profiles.length === 0) merged.profiles.push({ id: newProfileId(), name: DEFAULT_NAME, updatedAt: 0 });

  const uploads: [string, RecordDoc][] = [];
  for (const { id } of merged.profiles) {
    const saved = remote.records[id] ?? cleanRecord(null);
    const doc = mergeRecords(saved, readDoc(id));
    writeDoc(id, doc);
    // 아무것도 안 한 별명(설정도 처음 그대로)은 올리지 않는다.
    const empty = doc.settingsAt === 0 && doc.a.length === 0 && Object.keys(doc.clears).length === 0;
    if (!empty && stable(doc) !== stable(saved)) uploads.push([id, doc]);
  }
  for (const id of Object.keys(merged.deleted)) removeProfileData(id);

  const { active } = readRegistry(uid);
  writeRegistry(uid, {
    active: merged.profiles.some((item) => item.id === active) ? active : merged.profiles[0].id,
    list: merged.profiles,
    deleted: merged.deleted,
  });
  return { profiles: stable(merged) === stable(remote.profiles) ? null : merged, uploads };
}

async function upload(uid: string, { profiles, uploads }: ReturnType<typeof applyRemote>) {
  if (profiles) await callApi("/sync/profiles", "PUT", { uid, ...profiles });
  for (const [id, record] of uploads) await callApi(`/sync/records/${id}`, "PUT", { uid, record });
}

// ---------- 동기화 ----------

let held = 0; // 문제를 푸는 화면의 수
let dirty = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();

async function syncOnce(): Promise<boolean> {
  const account = getAccount();
  if (!account) return false;
  // 문제를 푸는 중에는 받은 내용을 적용하지 않는다. 풀던 별명이 지워져 기록이 다른 별명에 들어가지 않게.
  if (held > 0) {
    dirty = true;
    return false;
  }
  clearTimeout(timer);
  dirty = false;
  setState("syncing");
  try {
    const remote = await fetchRemote(account.uid);
    if (getAccount()?.uid !== account.uid) return false; // 받는 사이에 로그아웃했다
    if (held > 0) {
      dirty = true;
      setState("idle");
      return false;
    }
    const pending = applyRemote(account.uid, remote);
    notify();
    await upload(account.uid, pending);
    writeMeta(account.uid, { at: Date.now() });
    setState("ok");
    return true;
  } catch (error) {
    dirty = true;
    setState(error instanceof SyncError ? error.state : "error");
    clearTimeout(timer);
    if (state === "error" && held === 0) timer = setTimeout(() => void syncNow(), RETRY_MS);
    return false;
  }
}

// 한 번에 하나씩 맞춘다. 다 맞췄으면 true. 실패해도 던지지 않는다.
export function syncNow(): Promise<boolean> {
  const run = queue.then(syncOnce);
  queue = run;
  return run;
}

// 문제를 푸는 화면이 떠 있는 동안 부른다. 돌려준 함수를 부르면(끝내거나 나가면) 밀린 동기화를 한다.
export function holdSync() {
  held += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    held -= 1;
    if (held === 0 && dirty) void syncNow();
  };
}

function onChanged() {
  if (!getAccount()) return;
  dirty = true;
  clearTimeout(timer);
  if (held === 0) timer = setTimeout(() => void syncNow(), PUSH_DELAY_MS);
}

function onVisibility() {
  const account = getAccount();
  if (!account) return;
  if (document.visibilityState === "visible") return void syncNow();
  if (!dirty) return;
  // 앱을 바로 닫는 경우: 지금 별명의 기록만 먼저 올린다. 못 올려도 다음에 열 때 올라간다.
  const id = activeProfileId();
  const body = JSON.stringify({ uid: account.uid, record: readDoc(id) });
  void fetch(`/_api/sync/records/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    keepalive: new Blob([body]).size < KEEPALIVE_MAX,
    body,
  }).catch(() => undefined);
}

function onStart() {
  // 오프라인에서 로그아웃했으면 남은 로그인 쿠키를 지운다.
  if (!getAccount() && window.localStorage.getItem(LOGOUT_KEY)) void clearSession();
  void syncNow();
}

// 자동 동기화를 시작한다. 멈추는 함수를 돌려준다.
export function startSync() {
  window.addEventListener(CHANGED_EVENT, onChanged);
  window.addEventListener("online", onStart);
  document.addEventListener("visibilitychange", onVisibility);
  onStart();
  return () => {
    clearTimeout(timer);
    window.removeEventListener(CHANGED_EVENT, onChanged);
    window.removeEventListener("online", onStart);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

// ---------- 로그인·로그아웃 ----------

// 서버 기록을 받은 뒤에야 계정 공간으로 바꾼다. 실패하면 오류를 던지고 지금 공간을 그대로 쓴다.
export async function login(id: string, pw: string) {
  const { uid } = await callApi<Account>("/login", "POST", { id, pw });
  window.localStorage.removeItem(LOGOUT_KEY);
  const remote = await fetchRemote(uid);
  applyRemote(uid, remote);
  setAccount(remote.account);
  requestPersist();
  void syncNow();
}

async function clearSession() {
  try {
    window.localStorage.setItem(LOGOUT_KEY, "1");
    await callApi("/logout", "POST");
    window.localStorage.removeItem(LOGOUT_KEY);
  } catch {
    // 다음에 인터넷이 연결되면 다시 지운다.
  }
}

// erase: 이 기기에서 계정 기록도 지운다. 올리지 못한 기록이 있으면 지우지 않고 false를 돌려준다(force면 그래도 지운다).
export async function logout({ erase = false, force = false } = {}) {
  const account = getAccount();
  if (!account) return true;
  const synced = await syncNow();
  if (erase && !synced && !force) return false;
  setAccount(null);
  setState("idle");
  if (erase) {
    for (const { id } of readRegistry(account.uid).list) removeProfileData(id);
    window.localStorage.removeItem(registryKey(account.uid));
  }
  await clearSession();
  return true;
}

// ---------- 이 기기의 기존 기록을 계정에 담기 ----------

export type LocalProfile = Profile & { attempts: number };

export function localRecords(): LocalProfile[] {
  return readRegistry(null)
    .list.map((profile) => ({ ...profile, attempts: readDoc(profile.id).a.length }))
    .filter((profile) => profile.attempts > 0);
}

export function markAsked() {
  const account = getAccount();
  if (account) writeMeta(account.uid, { asked: true });
}

// target: 합칠 별명 id, 또는 "new"(새 별명으로)
export function importLocal(profile: LocalProfile, target: string) {
  const account = getAccount();
  if (!account) return;
  const registry = readRegistry(account.uid);
  let id = target;
  if (target === "new") {
    const name = profile.name === "게스트" ? DEFAULT_NAME : profile.name;
    // 로그인할 때 저절로 만든 빈 "나"가 있으면 그 자리를 쓴다.
    const blank = registry.list.find((item) => !item.updatedAt && readDoc(item.id).a.length === 0);
    if (!blank && registry.list.length >= MAX_PROFILES) throw new Error(`별명은 ${MAX_PROFILES}개까지 만들 수 있어요.`);
    id = blank?.id ?? newProfileId();
    const row = { id, name, updatedAt: Date.now() };
    writeRegistry(account.uid, {
      ...registry,
      active: id,
      list: blank ? registry.list.map((item) => (item.id === id ? row : item)) : [...registry.list, row],
    });
  }
  writeDoc(id, mergeRecords(readDoc(id), readDoc(profile.id)));
  writeMeta(account.uid, { from: { ...readMeta(account.uid).from, [profile.id]: id } });
  notify();
  dirty = true;
  void syncNow();
}
