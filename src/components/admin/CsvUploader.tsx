"use client";

import { useMemo, useState, useTransition } from "react";
import { Download, Upload } from "lucide-react";
import { importCompanies, type ImportResult } from "@/app/actions/admin";
import { IMPORT_FIELDS, parseCSV, toCSV } from "@/lib/csv";

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

const norm = (s: string) => s.toLowerCase().replace(/[\s_*()-]/g, "");

export function CsvUploader() {
  const [header, setHeader] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [pending, start] = useTransition();

  const onFile = async (f: File | undefined) => {
    setError(null); setResults(null);
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) return setError("CSV 파일만 업로드할 수 있습니다. Excel 파일은 'CSV UTF-8'로 저장 후 업로드하세요.");
    if (f.size > 5 * 1024 * 1024) return setError("파일은 5MB 이하만 가능합니다.");
    const data = parseCSV(await f.text());
    if (data.length < 2) return setError("헤더와 데이터 행이 필요합니다.");
    const [h, ...body] = data;
    setHeader(h); setRows(body);
    const auto: Record<string, number> = {};
    for (const fdef of IMPORT_FIELDS) {
      const idx = h.findIndex((col) => [fdef.key, ...fdef.aliases].map(norm).includes(norm(col)));
      if (idx >= 0) auto[fdef.key] = idx;
    }
    setMapping(auto);
  };

  const mapped = useMemo(() => rows.map((r) => Object.fromEntries(Object.entries(mapping).map(([k, i]) => [k, (r[i] ?? "").trim()]))), [rows, mapping]);
  const missing = ["nameZh", "region", "category"].filter((k) => mapping[k] === undefined);

  const run = () => start(async () => {
    try { setResults((await importCompanies(mapped)).results); } catch (e) { setError(e instanceof Error ? e.message : "오류"); }
  });

  const summary = results && {
    created: results.filter((r) => r.status === "created").length,
    duplicate: results.filter((r) => r.status === "duplicate").length,
    error: results.filter((r) => r.status === "error").length,
  };

  return (
    <div className="grid gap-5">
      <div className="card grid gap-4 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn-navy cursor-pointer"><Upload className="h-4 w-4" aria-hidden />CSV 선택<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>
          <button type="button" className="btn-outline" onClick={() => download("nexora_company_template.csv", toCSV([IMPORT_FIELDS.map((f) => f.key), ["示例企业", "示例企业有限公司", "Sample Co", "", "guangdong", "household", "manufacturer", "수납용품, 욕실용품", "Y", "N", "Y", "500", "", "", "", "관리자 직접 확인"]]))}><Download className="h-4 w-4" aria-hidden />템플릿 다운로드</button>
        </div>
        <p className="text-sm text-ink-muted">UTF-8 CSV, 최대 2,000행·5MB. 지역은 코드(guangdong) 또는 한국어/중국어 이름, 산업은 코드(household) 또는 이름으로 입력하세요. 테스트 기업 정보에는 &apos;데모 데이터&apos;를 표시해 주세요. 무단 수집(크롤링) 데이터는 등록하지 마세요.</p>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">{error}</p>}
      </div>

      {header.length > 0 && !results && (
        <>
          <section className="card p-6">
            <h2 className="mb-4 font-bold">1. 컬럼 매핑</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {IMPORT_FIELDS.map((f) => (
                <label key={f.key} className="grid gap-1 text-sm"><span className="font-semibold">{f.label}</span>
                  <select className="input" value={mapping[f.key] ?? ""} onChange={(e) => setMapping((m) => { const n = { ...m }; if (e.target.value === "") delete n[f.key]; else n[f.key] = Number(e.target.value); return n; })}>
                    <option value="">— 사용 안 함 —</option>
                    {header.map((h, i) => <option key={i} value={i}>{h}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {missing.length > 0 && <p className="mt-3 text-sm text-danger">필수 매핑 누락: {missing.join(", ")}</p>}
          </section>
          <section className="card overflow-x-auto p-6">
            <h2 className="mb-4 font-bold">2. 미리보기 ({rows.length}행 중 최대 10행)</h2>
            <table className="w-full min-w-[800px] text-left text-xs">
              <thead className="bg-surface"><tr><th className="px-2 py-2">행</th>{Object.keys(mapping).map((k) => <th key={k} className="px-2 py-2">{k}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">{mapped.slice(0, 10).map((r, i) => <tr key={i}><td className="px-2 py-2 text-ink-subtle">{i + 2}</td>{Object.keys(mapping).map((k) => <td key={k} className="max-w-[200px] truncate px-2 py-2">{r[k]}</td>)}</tr>)}</tbody>
            </table>
            <button type="button" disabled={pending || missing.length > 0} onClick={run} className="btn-navy mt-5">{pending ? "등록 중…" : `3. 중복 확인 후 ${rows.length}행 등록`}</button>
          </section>
        </>
      )}

      {results && summary && (
        <section className="card p-6" data-testid="import-results">
          <h2 className="mb-4 font-bold">업로드 결과</h2>
          <div className="mb-4 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold text-success">성공 {summary.created}</span>
            <span className="rounded-full bg-amber-50 px-3 py-1 font-bold text-warning">중복 {summary.duplicate}</span>
            <span className="rounded-full bg-red-50 px-3 py-1 font-bold text-danger">실패 {summary.error}</span>
            <button type="button" className="btn-outline btn-sm" onClick={() => download("nexora_import_result.csv", toCSV([["row", "status", "message", "slug"], ...results.map((r) => [r.row, r.status, r.message, r.slug ?? ""])]))}><Download className="h-4 w-4" aria-hidden />결과 다운로드</button>
            <button type="button" className="btn-outline btn-sm" onClick={() => { setResults(null); setHeader([]); setRows([]); }}>새 파일</button>
          </div>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto text-sm">
            {results.filter((r) => r.status !== "created").map((r) => <li key={r.row} className="py-2"><span className="font-mono text-ink-subtle">#{r.row}</span> <span className={r.status === "error" ? "font-semibold text-danger" : "font-semibold text-warning"}>{r.status}</span> {r.message}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
