import path from "path";
import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { L10n } from "../utils";

/** Shared look of every NEXORA PDF: black cover, gold accents, white pages. Used on the server and by scripts/. */
const dir = path.join(process.cwd(), "assets", "fonts");
for (const [family, file] of [["KR", "NotoSansKR"], ["SC", "NotoSansSC"]]) {
  Font.register({ family, fonts: [{ src: path.join(dir, `${file}-Regular.ttf`), fontWeight: 400 }, { src: path.join(dir, `${file}-Bold.ttf`), fontWeight: 700 }] });
}
// Korean breaks between words (keep words whole); Chinese may break after any character.
Font.registerHyphenationCallback((w) => (/[\u4e00-\u9fff]/.test(w) ? [...w].flatMap((c) => [c, ""]) : [w]));

export const C = { ink: "#1D1D20", muted: "#5F5F66", line: "#E4E0D6", surface: "#F7F6F2", navy: "#121214", gold: "#C2A15F", goldDark: "#7E6330" };
export type Lang = "ko" | "zh";
export const fontOf = (lang: Lang) => (lang === "zh" ? ["SC", "KR"] : ["KR", "SC"]) as unknown as string;

const s = StyleSheet.create({
  page: { paddingTop: 48, paddingBottom: 56, paddingHorizontal: 48, fontSize: 9.5, lineHeight: 1.65, color: C.ink },
  cover: { backgroundColor: C.navy, color: "#fff", padding: 56, justifyContent: "space-between" },
  h2: { fontSize: 13.5, fontWeight: 700, marginTop: 18, marginBottom: 7, paddingBottom: 4, borderBottomWidth: 1.2, borderBottomColor: C.gold },
  row: { flexDirection: "row", borderBottomWidth: 0.6, borderBottomColor: C.line },
  cell: { paddingVertical: 5, paddingHorizontal: 6 },
  foot: { position: "absolute", top: 800, left: 48, width: 499, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.muted },
  mark: { position: "absolute", top: 330, left: 40, right: 0, fontSize: 104, fontWeight: 700, color: C.gold, opacity: 0.13, transform: "rotate(-32deg)" },
});

export type Block =
  | { h: string }
  | { p: string }
  | { list: string[] }
  | { kv: [string, string][] }
  | { table: { head: string[]; rows: string[][]; widths?: number[] } }
  | { note: string };

export function Blocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((b, i) => {
    if ("h" in b) return <Text key={i} style={s.h2} minPresenceAhead={60}>{b.h}</Text>;
    if ("p" in b) return <Text key={i} style={{ marginBottom: 6 }}>{b.p}</Text>;
    if ("note" in b) return <Text key={i} style={{ marginTop: 8, padding: 8, backgroundColor: C.surface, color: C.muted, fontSize: 8.5 }}>{b.note}</Text>;
    if ("list" in b) return <View key={i} style={{ marginBottom: 4 }}>{b.list.map((t, j) => <View key={j} style={{ flexDirection: "row", marginBottom: 2.5 }} wrap={false}><Text style={{ width: 12, color: C.gold }}>•</Text><Text style={{ flex: 1 }}>{t}</Text></View>)}</View>;
    if ("kv" in b) return <View key={i} style={{ borderTopWidth: 0.6, borderTopColor: C.line }}>{b.kv.map(([k, v], j) => <View key={j} style={s.row} wrap={false}><Text style={[s.cell, { width: 130, color: C.muted, backgroundColor: C.surface }]}>{k}</Text><Text style={[s.cell, { flex: 1 }]}>{v}</Text></View>)}</View>;
    const { head, rows, widths } = b.table;
    const w = (j: number) => ({ flex: widths?.[j] ?? 1 });
    return (
      <View key={i} style={{ marginBottom: 6 }}>
        <View style={[s.row, { backgroundColor: C.navy, color: "#fff", fontWeight: 700, fontSize: 8.5 }]} wrap={false}>{head.map((t, j) => <Text key={j} style={[s.cell, w(j)]}>{t}</Text>)}</View>
        {rows.map((r, k) => <View key={k} style={s.row} wrap={false}>{r.map((t, j) => <Text key={j} style={[s.cell, w(j), { fontSize: 8.8 }, j === 0 ? { fontWeight: 700 } : {}]}>{t}</Text>)}</View>)}
      </View>
    );
  });
}

export function Doc({ lang, title, subtitle, tag, date, blocks, sample, contact }: { lang: Lang; title: string; subtitle: string; tag: string; date: string; blocks: Block[]; /** Big SAMPLE watermark on every page. */ sample?: boolean; contact?: string[] }) {
  const font = { fontFamily: fontOf(lang) };
  const mark = sample ? <Text style={s.mark} fixed>SAMPLE</Text> : null;
  return (
    <Document title={`${title} | NEXORA`} author="NEXORA GLOBAL AGENCY" language={lang}>
      <Page size="A4" style={[s.cover, font]}>
        <View>
          <Text style={{ fontSize: 22, fontWeight: 700, letterSpacing: 3 }}>NEXORA{lang === "ko" ? <Text style={{ fontSize: 13, letterSpacing: 0, color: C.gold }}>  넥소라</Text> : null}</Text>
          <Text style={{ fontSize: 8.5, letterSpacing: 2.4, color: C.gold, marginTop: 3 }}>GLOBAL AGENCY</Text>
        </View>
        <View>
          {sample && <Text style={{ alignSelf: "flex-start", backgroundColor: C.gold, color: C.navy, fontWeight: 700, fontSize: 11, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 16, letterSpacing: 2 }}>SAMPLE</Text>}
          <Text style={{ color: C.gold, fontSize: 10, marginBottom: 8 }}>{tag}</Text>
          <Text style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.35 }}>{title}</Text>
          <Text style={{ fontSize: 11.5, lineHeight: 1.7, color: "#C9C9CE", marginTop: 14 }}>{subtitle}</Text>
        </View>
        <View style={{ fontSize: 9, color: "#A5A5AC", lineHeight: 1.7 }}>
          {(contact ?? []).map((t) => <Text key={t}>{t}</Text>)}
          <Text>{date}</Text>
        </View>
        {mark}
      </Page>
      <Page size="A4" style={[s.page, font]}>
        <View style={s.foot} fixed>
          <Text>{sample ? (lang === "zh" ? "SAMPLE · 虚构示例，非真实企业或客户资料" : "SAMPLE · 가상의 예시이며 실제 기업이나 고객 자료가 아닙니다") : "NEXORA GLOBAL AGENCY"}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
        <Blocks blocks={blocks} />
        {mark}
      </Page>
    </Document>
  );
}
export const L = (lang: Lang) => (v: L10n) => v[lang] || v.ko;
