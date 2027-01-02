import "server-only";
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import type { DemoDB } from "../demo/store";
import type { AuditLog } from "../types";
import { ConflictError, rpc, supabase } from "./client";
import {
  AUDIT_TABLE, COLLECTIONS, DOC_TABLE, DOCUMENTS, diffRows, fullOps, listRows, toJson, unwrapDoc, wrapDoc,
  type DocumentProp, type Json, type Op, type Row,
} from "./collections";

/**
 * Supabase-backed store behind db() / ready() / save().
 *
 * - ready() asks the database which tables changed and downloads only those, once per request.
 * - db() then works on the request's own copy, so concurrent visitors never see each other's unsaved changes.
 * - save() sends only the changed fields, in one transaction. If someone else changed the same field, it throws ConflictError.
 */
type Snapshot = Map<string, { rev: number; rows: Row[] }>;
interface LoadResult { revs: Record<string, number>; rows: Record<string, [string, number, Json][]>; initialized: boolean }
interface Context { snap: Snapshot; write: boolean; view: Map<keyof DemoDB, unknown>; db: DemoDB }

const g = globalThis as unknown as { __nexoraSnap?: Snapshot; __nexoraBoot?: Promise<void>; __nexoraCtx?: WeakMap<object, Promise<Context> | Context> };
const contexts = (g.__nexoraCtx ??= new WeakMap());

const freeze = (v: unknown): void => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.freeze(v); Object.values(v).forEach(freeze); }
};

async function load(): Promise<{ snap: Snapshot; initialized: boolean }> {
  const before: Snapshot = g.__nexoraSnap ?? new Map();
  const known = Object.fromEntries([...before].map(([t, v]) => [t, v.rev]));
  let r: LoadResult;
  try {
    r = await rpc<LoadResult>("nexora_load", { known });
  } catch {
    await new Promise((ok) => setTimeout(ok, 300));
    r = await rpc<LoadResult>("nexora_load", { known });
  }
  const snap: Snapshot = new Map();
  for (const [t, rev] of Object.entries(r.revs)) {
    const fresh = r.rows[t];
    // Shared by every request on this server, so nothing may change it in place.
    const rows = fresh ? fresh.map(([id, pos, data]) => ({ id, pos, data })) : before.get(t)!.rows;
    if (fresh) freeze(rows);
    snap.set(t, { rev, rows });
  }
  // Keep the newest copy of each table when two requests load at the same time.
  const shared: Snapshot = new Map(g.__nexoraSnap);
  for (const [t, v] of snap) if (v.rev >= (shared.get(t)?.rev ?? -1)) shared.set(t, v);
  g.__nexoraSnap = shared;
  return { snap, initialized: r.initialized };
}

const byProp = new Map<string, (typeof COLLECTIONS)[number]>(COLLECTIONS.map((c) => [c.prop, c]));
const isDoc = (p: string): p is DocumentProp => (DOCUMENTS as readonly string[]).includes(p);

function read(ctx: Context, prop: keyof DemoDB): unknown {
  if (ctx.view.has(prop)) return ctx.view.get(prop);
  let v: unknown;
  const c = byProp.get(prop);
  if (c) {
    const rows = ctx.snap.get(c.table)?.rows ?? [];
    // The company list can be large. Pages only read it, so they share one frozen copy.
    v = prop === "companies" && !ctx.write ? rows.map((r) => r.data) : rows.map((r) => structuredClone(r.data));
  } else if (isDoc(prop)) {
    const row = ctx.snap.get(DOC_TABLE)?.rows.find((r) => r.id === prop);
    v = row ? unwrapDoc(prop, structuredClone(row.data)) : undefined;
  } else {
    // Audit entries are only added here (see recentAudit for reading); numbers come from nextNumber().
    v = prop === "audit" ? [] : prop === "version" ? 1 : 0;
  }
  ctx.view.set(prop, v);
  return v;
}

function makeContext(snap: Snapshot, write: boolean): Context {
  const ctx: Context = { snap, write, view: new Map(), db: {} as DemoDB };
  for (const p of [...COLLECTIONS.map((c) => c.prop), ...DOCUMENTS, "audit", "version", "ticketSeq", "orderSeq"] as (keyof DemoDB)[]) {
    Object.defineProperty(ctx.db, p, { enumerable: true, get: () => read(ctx, p), set: (v) => ctx.view.set(p, v) });
  }
  return ctx;
}

async function commit(ctx: Context) {
  const ops: Op[] = [];
  const next: [string, Row[]][] = [];
  for (const c of COLLECTIONS) {
    if (!ctx.view.has(c.prop)) continue;
    const r = diffRows(c.table, ctx.snap.get(c.table)?.rows ?? [], listRows(ctx.view.get(c.prop) as unknown[], c.key));
    if (r.ops.length) { ops.push(...r.ops); next.push([c.table, r.rows]); }
  }
  const docs = ctx.snap.get(DOC_TABLE)?.rows ?? [];
  const now = DOCUMENTS.map((k) => ({ id: k as string, data: ctx.view.has(k) ? wrapDoc(ctx.view.get(k)) : docs.find((r) => r.id === k)?.data }))
    .filter((r): r is { id: string; data: Json } => r.data !== undefined && !("value" in r.data && r.data.value === undefined));
  // Rows are compared in their stored order, so documents never move.
  const order = new Map(docs.map((r, i) => [r.id, i]));
  now.sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
  const unknown = docs.filter((r) => !now.some((x) => x.id === r.id));
  const d = diffRows(DOC_TABLE, docs.filter((r) => !unknown.includes(r)), now);
  if (d.ops.length) { ops.push(...d.ops); next.push([DOC_TABLE, [...d.rows, ...unknown]]); }
  const audit = (ctx.view.get("audit") as AuditLog[] | undefined) ?? [];
  if (audit.length) ops.push({ op: "put", t: AUDIT_TABLE, rows: audit.map((a) => [a.id, Date.parse(a.at), toJson(a) as unknown as Json]) });
  if (!ops.length) return;
  await rpc("nexora_commit", { ops });
  ctx.view.delete("audit");
  ctx.snap = new Map(ctx.snap);
  for (const [t, rows] of next) ctx.snap.set(t, { rev: ctx.snap.get(t)?.rev ?? 0, rows });
}

/** Once per server: fills an empty database, then applies changes that came with a new version of the site. */
async function boot(seed: () => DemoDB, upgrade: (db: DemoDB) => void) {
  let first = await load();
  if (!first.initialized) {
    const s = seed();
    await rpc("nexora_init", { ops: fullOps(s), seqs: { ticketSeq: s.ticketSeq, orderSeq: s.orderSeq } });
    first = await load();
  }
  const ctx = makeContext(first.snap, true);
  upgrade(ctx.db);
  try {
    await commit(ctx);
  } catch (e) {
    // Another server is applying the same upgrade.
    if (!(e instanceof ConflictError)) throw e;
  }
}

function requestKey(): object {
  const key = workAsyncStorage.getStore();
  if (!key) throw new Error("The database can only be used while answering a request.");
  return key;
}

export async function remoteReady(write: boolean, seed: () => DemoDB, upgrade: (db: DemoDB) => void) {
  const key = requestKey();
  let held = contexts.get(key);
  if (!held) {
    held = (async () => {
      g.__nexoraBoot ??= boot(seed, upgrade);
      try {
        await g.__nexoraBoot;
      } catch (e) {
        g.__nexoraBoot = undefined;
        throw e;
      }
      const ctx = makeContext((await load()).snap, write);
      contexts.set(key, ctx);
      return ctx;
    })();
    contexts.set(key, held);
    held.catch(() => contexts.delete(key));
  }
  const ctx = await held;
  if (write && !ctx.write) {
    ctx.write = true;
    ctx.view.delete("companies");
  }
}

function current(): Context {
  const ctx = contexts.get(requestKey());
  if (!ctx || ctx instanceof Promise) throw new Error("db() was used before `await ready()`.");
  return ctx;
}

export const remoteDb = () => current().db;
export const remoteSave = () => commit(current());
/** Forgets this request's copy, for example after a ConflictError. Call ready() again before db(). */
export const remoteForget = () => { contexts.delete(requestKey()); };
export const remoteNext = (name: "ticketSeq" | "orderSeq") => rpc<number>("nexora_next", { counter: name });
export const remoteQrScan = (id: string) => rpc<null>("nexora_qr_scan", { campaign: id });

export async function remoteAudit(limit: number): Promise<AuditLog[]> {
  const { data, error } = await supabase().from(AUDIT_TABLE).select("data").order("pos", { ascending: false }).limit(limit);
  if (error) throw new Error(`Supabase audit_logs failed: ${error.message}`);
  return data.map((r) => r.data as AuditLog);
}
