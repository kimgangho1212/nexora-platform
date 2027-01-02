/**
 * Copies a Demo Mode data folder (.demo-data) into Supabase: records, uploaded images, logos and attachments.
 *
 *   NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SECRET_KEY=… npm run db:import            # shows what would be copied
 *   NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SECRET_KEY=… npm run db:import -- --apply # copies it
 *
 * Only an empty database is filled. If the site already started with these keys, the database is not empty and nothing is changed.
 * Options: --from <folder> (default .demo-data), --skip-demo (leave out sample companies, articles and fairs).
 */
import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";
import type { DemoDB } from "../src/lib/demo/store";
import { COLLECTIONS, DOCUMENTS, fullOps } from "../src/lib/data/collections";

const args = process.argv.slice(2);
const from = args.includes("--from") ? args[args.indexOf("--from") + 1] : ".demo-data";
const fail = (m: string): never => { console.error(m); process.exit(1); };

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY first.");
  const file = path.join(from, "db.json");
  if (!fs.existsSync(file)) return fail(`${file} not found.`);
  const db = JSON.parse(fs.readFileSync(file, "utf8")) as DemoDB;
  const lists = db as unknown as Record<string, { isDemo?: boolean }[] | undefined>;
  for (const c of COLLECTIONS) lists[c.prop] ??= [];
  db.audit ??= [];
  for (const d of ["settings", "siteContent"] as const) if (!db[d]) return fail(`${file} has no ${d}. Start the site once in Demo Mode to bring the file up to date.`);
  if (args.includes("--skip-demo")) for (const k of ["companies", "experts", "posts", "exhibitions"]) lists[k] = lists[k]!.filter((x) => !x.isDemo);

  const files = (["media", "logos", "consultations"] as const).flatMap((folder) => {
    const dir = path.join(from, folder);
    return fs.existsSync(dir) ? fs.readdirSync(dir).map((name) => ({ bucket: `nexora-${folder}`, name, path: path.join(dir, name) })) : [];
  });
  for (const c of COLLECTIONS) if (lists[c.prop]!.length) console.log(`${c.table.padEnd(16)} ${lists[c.prop]!.length}`);
  console.log(`${"documents".padEnd(16)} ${DOCUMENTS.filter((k) => db[k] !== undefined).length}\n${"audit_logs".padEnd(16)} ${db.audit.length}\n${"files".padEnd(16)} ${files.length}`);
  const ops = fullOps(db);
  if (!args.includes("--apply")) return console.log("\nNothing was copied. Add --apply to copy.");

  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const state = await sb.rpc("nexora_load", { known: {} });
  if (state.error) return fail(`Could not read the database: ${state.error.message}`);
  if (state.data.initialized) return fail("The database already has data. Nothing was changed.");
  // Files first: a record never points to a file that is missing, and running again after a failure is safe.
  const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" };
  for (const f of files) {
    const r = await sb.storage.from(f.bucket).upload(f.name, fs.readFileSync(f.path), { upsert: true, contentType: TYPES[path.extname(f.name)] ?? "application/octet-stream" });
    if (r.error) return fail(`${f.path}: ${r.error.message}`);
  }
  const r = await sb.rpc("nexora_init", { ops, seqs: { ticketSeq: db.ticketSeq ?? 0, orderSeq: db.orderSeq ?? 0 } });
  if (r.error) return fail(`Could not save: ${r.error.message}`);
  if (!r.data) return fail("The database was filled by someone else at the same time. Nothing was changed.");
  console.log("\nDone.");
}
main();
