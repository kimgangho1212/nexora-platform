/**
 * Writes the sample reports to public/samples: PDFs plus page images for the on-page preview.
 * Usage: npm run samples:generate   (needs pdftoppm from poppler-utils and cwebp-capable sharp)
 */
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { renderToFile } from "@react-pdf/renderer";
import sharp from "sharp";
import { Doc } from "../src/lib/pdf/kit";
import { SAMPLES, sampleBlocks } from "../src/lib/pdf/samples";

async function main() {
  const out = path.join(process.cwd(), "public", "samples");
  fs.mkdirSync(out, { recursive: true });
  const pages: Record<string, number> = {};
  for (const r of SAMPLES) for (const lang of ["ko", "zh"] as const) {
    const name = `${r.key}-${lang}`;
    const pdf = path.join(out, `NEXORA_SAMPLE_${name}.pdf`);
    await renderToFile(<Doc sample lang={lang} tag="Sample Report" title={r.title[lang]} subtitle={r.desc[lang]} date={lang === "zh" ? "示例文件" : "예시 문서"} blocks={sampleBlocks(r.key, lang)} />, pdf);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sample-"));
    execFileSync("pdftoppm", ["-r", "110", "-png", pdf, path.join(tmp, "p")]);
    const files = fs.readdirSync(tmp).sort();
    for (const [i, f] of files.entries()) await sharp(path.join(tmp, f)).webp({ quality: 80 }).toFile(path.join(out, `${name}-${i + 1}.webp`));
    fs.rmSync(tmp, { recursive: true });
    pages[name] = files.length;
  }
  fs.writeFileSync(path.join(process.cwd(), "src/lib/pdf/sample-pages.json"), JSON.stringify(pages, null, 2) + "\n");
  console.log(pages);
}
main();
