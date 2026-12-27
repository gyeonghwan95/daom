/**
 * 다른 직역 업무·자격 표방 재발 방지 검사 (2026-12-27 전수검사)
 * Usage: npm run check:profession-claims
 *
 * 빌드된 out/ 의 화면 문구·메타·JSON-LD를 본다.
 * ‘전문 법무사’ 표현과 주소·제목은 사용자 결정(2026-12-27)으로 유지하므로 검사하지 않는다.
 * 근거: 법무사표시·광고규칙 제4조(비교, 결과 기대), 제7조(제휴·염가),
 *       변호사법 제112조 제3호, 법무사법 제2조.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");

/** [이름, 패턴, 부정 문맥이면 허용할지] */
const RULES = [
  ["특화 표방", /특화(된|되어 있는) (법무사|사무소)|사건에 특화/g, true],
  ["법률자문 표방", /법률\s?자문을? ?(제공|합니다|해 ?드|맡아|맡습)|자문을 수행/g, true],
  ["취득세 신고 대행", /취득세 신고(·납부)?(를|는|까지)? ?(대행|대리)|취득세 신고·납부[를는]? (이 사무소가 )?담당/g, true],
  ["소송 대리 표방", /소송 ?대리(를|까지) (합니다|맡|제공|진행)/g, true],
  ["모호한 업무범위", /사안별로 지원 범위|별도 영역일 수/g, false],
  ["다른 사무소 비교·유인", /다른 (곳|법무사|사무소)에서 받은 견적|최저 ?(견적|보수|비용)|업계 최저/g, true],
  ["결과 보증", /(인가|면책|승소|인용)(를|을)? ?(보장합니다|확실)|성공률/g, true],
];
const NEGATED = /않|아니|아닙|없습|금지|못합니다|수 없/;

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

function toText(html) {
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const meta = [...html.matchAll(/<(?:meta|img)[^>]*(?:content|alt)="([^"]*)"/g)].map((m) => m[1]);
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, "\n");
  return decode([body, ...meta, ...jsonLd].join("\n"));
}

const hits = new Map();
let pages = 0;
for (const file of readdirSync(OUT, { recursive: true })) {
  if (!String(file).endsWith(".html")) continue;
  const raw = readFileSync(path.join(OUT, String(file)), "utf8");
  pages += 1;
  const text = toText(raw);
  const add = (name, sample) => {
    const key = `${name} | ${sample}`;
    if (!hits.has(key)) hits.set(key, []);
    hits.get(key).push(String(file));
  };
  for (const [name, pattern, allowNegated] of RULES) {
    for (const m of text.matchAll(pattern)) {
      const around = text.slice(Math.max(0, m.index - 40), m.index + 70).replace(/\s+/g, " ");
      if (allowNegated && NEGATED.test(around)) continue;
      add(name, around);
    }
  }
}

if (pages === 0) {
  console.error("out/ 에 HTML이 없습니다. 먼저 npm run build 를 실행하세요.");
  process.exit(1);
}
for (const [key, files] of [...hits].sort((a, b) => b[1].length - a[1].length)) {
  console.error(`[${files.length}쪽] ${key}  (예: ${files[0]})`);
}
console.log(`검사 ${pages}쪽, 문제 문구 ${hits.size}종`);
if (hits.size > 0) process.exitCode = 1;
