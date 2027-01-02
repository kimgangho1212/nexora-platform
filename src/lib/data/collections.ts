import type { DemoDB } from "../demo/store";

/**
 * How the app's data maps to database tables. Pure code: also used by scripts/import-demo-data.ts.
 * Every list in DemoDB is a table, and every single object is a row of `site_documents`.
 */
export const COLLECTIONS = [
  { prop: "users", table: "members", key: "id" },
  { prop: "companies", table: "companies", key: "id" },
  { prop: "experts", table: "experts", key: "id" },
  { prop: "consultations", table: "consultations", key: "id" },
  { prop: "posts", table: "posts", key: "slug" },
  { prop: "exhibitions", table: "exhibitions", key: "id" },
  { prop: "faqs", table: "faqs", key: "id" },
  { prop: "plans", table: "plans", key: "code" },
  { prop: "payments", table: "payments", key: "id" },
  { prop: "subscriptions", table: "subscriptions", key: "id" },
  { prop: "media", table: "media", key: "id" },
  { prop: "categories", table: "categories", key: "slug" },
  { prop: "navItems", table: "nav_items", key: "id" },
  { prop: "servicePrices", table: "service_prices", key: "key" },
  { prop: "notices", table: "notices", key: "id" },
  { prop: "qrCampaigns", table: "qr_campaigns", key: "id" },
  { prop: "notifications", table: "notifications", key: "id" },
] as const;
export type CollectionProp = (typeof COLLECTIONS)[number]["prop"];

export const DOCUMENTS = ["settings", "siteContent", "about", "removedCategories", "navVersion"] as const;
export type DocumentProp = (typeof DOCUMENTS)[number];
export const DOC_TABLE = "site_documents";
export const AUDIT_TABLE = "audit_logs";

// Adding a field to DemoDB without deciding where it is stored is a type error here.
type Stored = CollectionProp | DocumentProp | "audit" | "version" | "ticketSeq" | "orderSeq";
type Missing = Exclude<keyof DemoDB, Stored>;
const allStored: [Missing] extends [never] ? true : Missing = true;
void allStored;

export type Json = Record<string, unknown>;
export interface Row { id: string; pos: number; data: Json }
export type Op =
  | { op: "put"; t: string; rows: [string, number, Json][] }
  | { op: "set"; t: string; id: string; pos: number | null; set: Json; unset: string[]; prev: Json; absent: string[] }
  | { op: "del"; t: string; ids: string[] };

/** Timestamps everyone touches. The last write wins, so they never make two people's edits collide. */
const LAST_WRITE_WINS = new Set(["updatedAt", "staffReadAt", "customerReadAt"]);

/** PostgreSQL refuses NUL characters and half emoji (left behind by slice()), so they are cleaned first. */
const clean = (_: string, v: unknown) =>
  typeof v === "string" ? (v as string & { toWellFormed(): string }).toWellFormed().replaceAll("\0", "") : v;
const text = (v: unknown) => JSON.stringify(v, clean);
export const toJson = <T,>(v: T): T => JSON.parse(text(v)) as T;

/** Arrays and numbers are wrapped, because a row's data is always an object. */
export const wrapDoc = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : { value: v });
export const unwrapDoc = (key: DocumentProp, d: Json): unknown => (key === "removedCategories" || key === "navVersion" ? d.value : d);

/** Gives every row a position that keeps the list's order, moving as few existing rows as possible. */
export function positions(ids: string[], known: Map<string, number>): number[] {
  const out: (number | null)[] = [];
  let last = -Infinity;
  for (const id of ids) {
    const p = known.get(id);
    if (p !== undefined && p > last) { out.push(p); last = p; } else out.push(null);
  }
  for (let i = 0; i < out.length; i++) {
    if (out[i] !== null) continue;
    let end = i;
    while (end < out.length && out[end] === null) end++;
    const before = i > 0 ? out[i - 1]! : null;
    const after = end < out.length ? out[end]! : null;
    const n = end - i;
    for (let k = 0; k < n; k++) {
      out[i + k] = before === null && after === null ? k + 1
        : before === null ? after! - n + k
        : after === null ? before + k + 1
        : before + ((after - before) * (k + 1)) / (n + 1);
    }
    i = end;
  }
  return out as number[];
}

/** Compares one list with what was loaded. Returns the changes to send and the rows as they will be stored. */
export function diffRows(table: string, base: Row[], now: { id: string; data: Json }[]): { ops: Op[]; rows: Row[] } {
  const old = new Map(base.map((r) => [r.id, r]));
  const pos = positions(now.map((r) => r.id), new Map(base.map((r) => [r.id, r.pos])));
  const put: [string, number, Json][] = [];
  const sets: Op[] = [];
  const seen = new Set<string>();
  const rows = now.map((r, i): Row => {
    if (!r.id || seen.has(r.id)) throw new Error(`${table}: missing or repeated id "${r.id}"`);
    seen.add(r.id);
    const b = old.get(r.id);
    if (!b) {
      const data = toJson(r.data);
      put.push([r.id, pos[i], data]);
      return { id: r.id, pos: pos[i], data };
    }
    const moved = b.pos !== pos[i];
    if (b.data === r.data && !moved) return b;
    const set: Json = {}, prev: Json = {}, unset: string[] = [], absent: string[] = [];
    for (const k of new Set([...Object.keys(b.data), ...Object.keys(r.data)])) {
      const was = text(b.data[k]), is = text(r.data[k]);
      if (was === is) continue;
      if (is === undefined) unset.push(k); else set[k] = JSON.parse(is);
      if (LAST_WRITE_WINS.has(k)) continue;
      if (was === undefined) absent.push(k); else prev[k] = b.data[k];
    }
    if (!moved && !unset.length && !Object.keys(set).length) return b;
    sets.push({ op: "set", t: table, id: r.id, pos: moved ? pos[i] : null, set, unset, prev, absent });
    return { id: r.id, pos: pos[i], data: toJson(r.data) };
  });
  const gone = base.filter((r) => !seen.has(r.id)).map((r) => r.id);
  // Deletes go first, so a deleted record's slug or email can be used again in the same save.
  const ops: Op[] = [];
  if (gone.length) ops.push({ op: "del", t: table, ids: gone });
  ops.push(...sets);
  if (put.length) ops.push({ op: "put", t: table, rows: put });
  return { ops, rows };
}

export const listRows = (list: readonly unknown[], key: string) => list.map((data) => ({ id: String((data as Json)[key] ?? ""), data: data as Json }));

/** Everything in a DemoDB as inserts, for an empty database. */
export function fullOps(db: DemoDB): Op[] {
  const ops = COLLECTIONS.flatMap((c) => diffRows(c.table, [], listRows(db[c.prop], c.key)).ops);
  ops.push(...diffRows(DOC_TABLE, [], DOCUMENTS.filter((k) => db[k] !== undefined).map((k) => ({ id: k, data: wrapDoc(db[k]) }))).ops);
  if (db.audit.length) ops.push({ op: "put", t: AUDIT_TABLE, rows: db.audit.map((a) => [a.id, Date.parse(a.at), toJson(a) as unknown as Json]) });
  return ops;
}
