/**
 * 여백 메모가 실제로 몇 쪽에 붙는지 out/*.html로 센다(빌드 뒤에 실행).
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-margin-notes.mjs
 *
 * 쪽마다 확인하는 것: 파일이 있는지, 붙일 소제목(near)이 본문에 있는지, 메모 글이 그 쪽에 실려 있는지,
 * 다른 쪽에 새어 들어가지 않았는지, 금지 표현이 없는지.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { LAWYER_MARGIN_NOTES } from "../src/data/lawyer-margin-notes.ts";

const OUT = "out";
const BANNED = /같은 업무|여기가 맞나요|반드시|무조건|확실히|보장|100%|최고|키워드|검색 ?노출|상위 ?노출|랜딩|SEO/i;
const strip = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ");
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name !== "_next") walk(join(dir, entry.name));
    } else if (entry.name.endsWith(".html")) files.push(join(dir, entry.name));
  }
})(OUT);

let attached = 0;
let problems = 0;
const notes = Object.entries(LAWYER_MARGIN_NOTES).flatMap(([path, list]) => list.map((note) => ({ path, ...note })));
for (const note of notes) {
  const file = [join(OUT, `${note.path}.html`), join(OUT, note.path, "index.html")].find(existsSync);
  const html = file ? readFileSync(file, "utf8") : "";
  const heading = [...strip(html).matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g)].map((m) => text(m[1])).find((h) => h.includes(note.near));
  const issues = [
    !file && "페이지 없음",
    file && !heading && `소제목 "${note.near}" 없음`,
    file && !html.includes(note.text) && "메모 글이 HTML에 없음",
    BANNED.test(`${note.text} ${note.basis}`) && "금지 표현",
  ].filter(Boolean);
  if (issues.length) problems += 1;
  else attached += 1;
  console.log(`${issues.length ? "✗" : "✓"} ${note.path} → ${heading ?? "-"}${issues.length ? `  [${issues.join(", ")}]` : ""}`);
}

const pages = new Map();
for (const file of files) {
  const html = readFileSync(file, "utf8");
  for (const note of notes) if (html.includes(note.text)) pages.set(note.text, [...(pages.get(note.text) ?? []), relative(OUT, file)]);
}
const spread = [...pages.values()].filter((list) => list.length > 1);
console.log(`\n메모 ${notes.length}개 / 실제로 붙는 쪽 ${attached}쪽 / 문제 ${problems}개 / 전체 html ${files.length}쪽 / 두 쪽 이상에 실린 메모 ${spread.length}개`);
process.exit(problems || spread.length ? 1 : 0);
