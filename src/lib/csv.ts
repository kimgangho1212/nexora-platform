/** Minimal RFC4180 CSV parser/serializer (quotes, escaped quotes, CRLF, BOM). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') {
        if (s[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export function toCSV(rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    // Prevent CSV formula injection when opened in spreadsheet apps.
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

export const IMPORT_FIELDS = [
  { key: "nameKo", label: "한국어 기업명", aliases: ["nameko", "기업명", "한국어기업명", "회사명"] },
  { key: "nameZh", label: "중국어 기업명 *", aliases: ["namezh", "중국어기업명", "企业名称", "公司名称"] },
  { key: "sampleAvailable", label: "샘플 제작 (Y/N)", aliases: ["sampleavailable", "샘플", "샘플제작", "打样"] },
  { key: "capacity", label: "생산 능력", aliases: ["capacity", "생산능력", "产能"] },
  { key: "exportExperience", label: "수출 경험", aliases: ["exportexperience", "수출경험", "出口经验"] },
  { key: "certifications", label: "보유 인증", aliases: ["certifications", "인증", "보유인증", "认证"] },
  { key: "nameEn", label: "영문 기업명", aliases: ["nameen", "영문기업명", "english name"] },
  { key: "creditCode", label: "통일사회신용코드", aliases: ["creditcode", "신용코드", "统一社会信用代码"] },
  { key: "region", label: "지역(성/시) *", aliases: ["region", "지역", "省份", "地区"] },
  { key: "category", label: "산업 *", aliases: ["category", "산업", "업종", "行业"] },
  { key: "type", label: "기업 유형", aliases: ["type", "기업유형", "类型"] },
  { key: "products", label: "주요 제품", aliases: ["products", "주요제품", "主要产品"] },
  { key: "oem", label: "OEM 가능", aliases: ["oem"] },
  { key: "odm", label: "ODM 가능", aliases: ["odm"] },
  { key: "exportable", label: "수출 가능", aliases: ["exportable", "수출", "出口"] },
  { key: "moq", label: "MOQ", aliases: ["moq", "起订量"] },
  { key: "website", label: "홈페이지", aliases: ["website", "홈페이지", "官网"] },
  { key: "introKo", label: "소개(한국어)", aliases: ["introko", "소개"] },
  { key: "introZh", label: "소개(중국어)", aliases: ["introzh", "简介"] },
  { key: "source", label: "데이터 출처 *", aliases: ["source", "출처", "来源"] },
] as const;
