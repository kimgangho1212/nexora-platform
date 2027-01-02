/**
 * Checks that every page, layout, route handler and server action loads the data first: `await ready()`.
 * Without it the page works in Demo Mode but fails with a database, so this runs as part of `npm run lint`.
 * `npm run check:store -- --fix` adds the missing calls.
 */
import fs from "fs";
import path from "path";
import ts from "typescript";

const fix = process.argv.includes("--fix");
const STORE = "@/lib/demo/store";
// No store data: the 404 page, its catch-all route and robots.txt. Uploaded images are read straight from file storage.
const SKIP = new Set(["not-found.tsx", "[...rest]/page.tsx", "robots.ts", "api/media/[file]/route.ts", "api/company-logo/[file]/route.ts"].map((f) => path.normalize(f)));
const NO_DATA = new Set(["generateStaticParams"]);

const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const problems: string[] = [];

for (const file of walk("src/app").filter((f) => /\.tsx?$/.test(f))) {
  if ([...SKIP].some((s) => file.endsWith(path.sep + s))) continue;
  const src = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const action = /^\s*["']use server["']/.test(src);
  const call = action ? 'await ready("write");' : "await ready();";
  const edits: { at: number; text: string }[] = [];
  for (const n of sf.statements) {
    const mods = ts.canHaveModifiers(n) ? ts.getModifiers(n) ?? [] : [];
    if (!mods.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    const arrow = ts.isVariableStatement(n) && n.declarationList.declarations.some((d) => d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)));
    if (arrow) { problems.push(`${file}: write exported functions as "export async function"`); continue; }
    if (!ts.isFunctionDeclaration(n) || !n.body || NO_DATA.has(n.name?.text ?? "")) continue;
    const first = n.body.statements[0]?.getText(sf) ?? "";
    if (/^await ready\(("write"|"read")?\);/.test(first) && (!action || first.includes('"write"'))) continue;
    problems.push(`${file}: ${n.name?.text ?? "default"} must start with ${call}`);
    if (!mods.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword)) edits.push({ at: n.getChildren(sf).find((c) => c.kind === ts.SyntaxKind.FunctionKeyword)!.getStart(sf), text: "async " });
    edits.push({ at: n.body.getStart(sf) + 1, text: `\n  ${call}` });
  }
  if (fix && edits.length) {
    let out = src;
    for (const e of edits.sort((a, b) => b.at - a.at)) out = out.slice(0, e.at) + e.text + out.slice(e.at);
    const has = out.match(/import \{([^}]*)\} from "@\/lib\/demo\/store";/);
    if (has) { if (!/\bready\b/.test(has[1])) out = out.replace(has[0], `import {${has[1].trimEnd()}, ready } from "${STORE}";`); }
    else {
      const imports = sf.statements.filter(ts.isImportDeclaration);
      const line = `import { ready } from "${STORE}";\n`;
      const at = imports.length ? out.indexOf("\n", out.indexOf(imports.at(-1)!.getText(sf)) + imports.at(-1)!.getText(sf).length - 1) + 1 : 0;
      out = out.slice(0, at) + line + out.slice(at);
    }
    fs.writeFileSync(file, out);
  }
}

if (problems.length && !fix) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(fix ? `Fixed ${problems.length}` : "Every page and action loads its data first.");
