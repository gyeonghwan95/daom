/**
 * 조문 대조 렌즈(LawRefEnhancer)가 보여 줄 조문 원문 → src/data/law-texts.json
 *
 * 저장소에 받아 둔 국가법령정보센터 원문(reports/resources-2026-10-11/sources)에서 필요한 항만 글자 그대로 잘라 낸다.
 * 사람이 옮겨 적지 않는다 — 고칠 일이 있으면 원문 파일을 새로 받고 이 스크립트를 다시 돌린다.
 *   node scripts/generate-law-texts.mjs          만들기
 *   node scripts/generate-law-texts.mjs --check  지금 파일이 원문과 같은지만 확인(tests/law-lens.spec.mjs도 같은 함수를 쓴다)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SOURCES = join(ROOT, "reports/resources-2026-10-11/sources");
export const OUT = join(ROOT, "src/data/law-texts.json");

/** from부터 to 앞까지가 화면에 나가는 한 덩어리다. effective는 원문 파일 머리에 적힌 시행일 */
const PLAN = {
  "civil-1019-1": { law: "민법", jo: "제1019조", article: "제1019조 제1항", heading: "승인, 포기의 기간", effective: "2026-03-17", file: "civil1019.txt", parts: [["①상속인은 상속개시있음을", "②상속인은"]] },
  "civil-1019-3": { law: "민법", jo: "제1019조", article: "제1019조 제3항", heading: "승인, 포기의 기간", effective: "2026-03-17", file: "civil1019.txt", parts: [["③ 제1항에도", "④ 제1항에도"]] },
  "civil-1026": { law: "민법", jo: "제1026조", article: "제1026조", heading: "법정단순승인", effective: "2026-03-17", file: "civil1026.txt", parts: [["다음 각호의 사유가", "1. 상속인이"], ["1. 상속인이", "2. 상속인이"], ["2. 상속인이", "3. 상속인이"], ["3. 상속인이", "[2002.1.14"]] },
  "civil-921": { law: "민법", jo: "제921조", article: "제921조", heading: "친권자와 그 자간 또는 수인의 자간의 이해상반행위", effective: "2026-03-17", file: "civil921.txt", parts: [["①법정대리인인", "②법정대리인인"], ["②법정대리인인", " 위로 아래로"]] },
  "civilproc-470": { law: "민사소송법", jo: "제470조", article: "제470조", heading: "이의신청의 효력", effective: "2026-10-02", file: "civilproc470.txt", parts: [["①채무자가", "②제1항의"], ["②제1항의", null]] },
  "commercial-182": { law: "상법", jo: "제182조", article: "제182조 제1항", heading: "본점, 지점의 이전등기", effective: "2026-09-10", file: "t.html", parts: [["① 회사가 본점을 이전한 경우에는", "② 회사가 지점을"]] },
  "commercial-183": { law: "상법", jo: "제183조", article: "제183조", heading: "변경등기", effective: "2026-09-10", file: "commercial183.txt", parts: [["제180조 각 호의", "[전문개정"]] },
  "commercial-317-4": { law: "상법", jo: "제317조", article: "제317조 제4항", heading: "설립의 등기", effective: "2026-09-10", file: "commercial317.txt", parts: [["④제181조", /[.](?=\s|$)/]] },
  "localtax-20-1": { law: "지방세법", jo: "제20조", article: "제20조 제1항", heading: "신고 및 납부", effective: "2026-01-01", file: "localtax20.txt", parts: [["① 취득세 과세물건을", "② 취득세 과세물건을"]] },
  "regact-51": { law: "부동산등기법", jo: "제51조", article: "제51조", heading: "등기필정보가 없는 경우", effective: "2025-01-31", file: "regact51.txt", parts: [["제50조제2항의 경우에", null]] },
  "regrule-62": { law: "부동산등기규칙", jo: "제62조", article: "제62조", heading: "인감증명 등의 유효기간", effective: "2025-01-31", file: "regrule62.txt", parts: [["등기신청서에 첨부하는", " 위로 아래로"]] },
};

const decode = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<\/?[a-zA-Z!][^>]*>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
export const flat = (text) => text.replace(/\s+/g, " ").trim();
export const readSource = (file) => flat(decode(readFileSync(join(SOURCES, file), "utf8")));

export function buildLawTexts() {
  return Object.fromEntries(
    Object.entries(PLAN).map(([id, { file, parts, ...meta }]) => {
      const source = readSource(file);
      const paragraphs = parts.map(([from, to]) => {
        const start = source.indexOf(from);
        if (start < 0) throw new Error(`${id}: "${from}"를 ${file}에서 찾지 못했습니다`);
        let end = source.length;
        if (to instanceof RegExp) {
          const hit = to.exec(source.slice(start));
          if (hit) end = start + hit.index + hit[0].length;
        } else if (to) {
          end = source.indexOf(to, start + from.length);
          if (end < 0) throw new Error(`${id}: 끝 "${to}"를 ${file}에서 찾지 못했습니다`);
        }
        return source.slice(start, end).trim();
      });
      return [id, { ...meta, checked: "2026-10-11", file, paragraphs }];
    }),
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const next = `${JSON.stringify(buildLawTexts(), null, 2)}\n`;
  if (process.argv.includes("--check")) {
    const same = existsSync(OUT) && readFileSync(OUT, "utf8").replace(/\r\n/g, "\n") === next;
    console.log(same ? "조문 원문이 받아 둔 파일과 같습니다" : "조문 원문이 받아 둔 파일과 다릅니다");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(OUT, next);
  for (const [id, item] of Object.entries(JSON.parse(next))) console.log(`${id}  ${item.law} ${item.article} (시행 ${item.effective})\n   ${item.paragraphs.join("\n   ")}`);
}
