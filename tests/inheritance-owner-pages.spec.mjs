/**
 * '부산 상속 법무사'·'부산 상속전문 법무사' 담당 두 쪽의 약속(2026-12-31).
 * - 후기 인용은 네이버 방문자 후기 원문과 같아야 한다.
 * - 서류 사진 파일이 실제로 있어야 한다.
 * - 예시로 엮은 글(illustrative)을 상담 사례 자리에 두지 않는다.
 * - 화면에 들어오기 전 내용을 투명하게 두지 않는다(스크롤 없이 찍는 검색엔진 화면에서 빈칸이 된다).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { specialistRecoverySpec } from "../src/lib/naver-recovery/specialist.ts";
import { FIRST_SCREEN_CHOICES, splitHeadline, splitSentences } from "../src/lib/inheritance/first-screen.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");
const blocks = specialistRecoverySpec.sections.flatMap((section) => section.blocks);

test("후기 인용은 네이버 방문자 후기 원문 그대로다", () => {
  const feed = JSON.parse(read("public/data/naver-place-reviews.json"));
  const quotes = blocks.filter((b) => b.kind === "quotes").flatMap((b) => b.items);
  assert.ok(quotes.length >= 2);
  for (const quote of quotes) {
    const review = feed.items.find((item) => item.id === quote.id);
    assert.ok(review, `후기가 없음: ${quote.id}`);
    assert.ok(review.body.replace(/\s+/g, " ").includes(quote.text), `원문과 다름: ${quote.text.slice(0, 30)}`);
  }
});

test("서류 사진 파일이 있고 설명이 비어 있지 않다", () => {
  const photos = blocks.filter((b) => b.kind === "evidence").flatMap((b) => b.items);
  assert.equal(photos.length, 4);
  for (const photo of photos) {
    assert.ok(fs.existsSync(path.join(ROOT, "public", photo.src)), photo.src);
    assert.ok(photo.alt.includes("가림"), "개인정보를 가렸다는 말이 alt에 있어야 한다");
    assert.ok(photo.body.length > 60);
  }
});

test("예시 사례는 두 담당 쪽에 싣지 않는다", () => {
  const dir = path.join(ROOT, "src/content/cases");
  const examples = fs
    .readdirSync(dir)
    .filter((file) => /^illustrative:\s*true/m.test(fs.readFileSync(path.join(dir, file), "utf8")))
    .map((file) => file.replace(/\.mdx$/, ""));
  assert.ok(examples.length > 0);
  const specialist = JSON.stringify(specialistRecoverySpec);
  const builder = read("src/lib/local-landing/keyword-builder.ts");
  for (const slug of examples) {
    assert.ok(!specialist.includes(slug), slug);
    assert.ok(!builder.includes(slug), slug);
  }
});

test("스크롤 연동 등장 효과는 투명에서 시작하지 않는다", () => {
  const css = read("src/app/globals.css");
  for (const name of ["home-rise", "rail-body", "rail-outcome", "tl-card", "about-rise", "how-num"]) {
    const start = css.indexOf(`@keyframes ${name} {`);
    assert.ok(start >= 0, name);
    const body = css.slice(start, css.indexOf("\n}", start));
    assert.ok(!/opacity/.test(body), `${name}에 opacity가 있다`);
  }
});

test("화면 진입 효과(framer-motion)도 투명에서 시작하지 않는다", () => {
  const files = ["src/lib/motion.ts", "src/components/motion/Reveal.tsx", "src/components/home/HomeContactClosing.tsx", "src/components/home/HomeSectionHeader.tsx", "src/components/media/YoutubeVideoSection.tsx"];
  for (const file of files) assert.ok(!/opacity: 0/.test(read(file).replace(/\/\*[\s\S]*?\*\//g, "")), file);
});

test("본문 사진은 스크롤을 시작한 뒤에만 가린다", () => {
  const code = read("src/components/motion/InkReveal.tsx");
  assert.match(code, /addEventListener\("scroll", start, \{ once: true, passive: true \}\)/);
  assert.ok(!/setTimeout\(/.test(code), "시간이 지나면 저절로 가리는 코드가 없어야 한다");
});

test("등기필정보 사진은 문구를 얹지 않고, 두 쪽의 표는 휴대폰에서 쌓아 보인다", () => {
  const template = read("src/components/page-data/PageDataTemplate.tsx");
  const src = template.match(/src: "(\/image\/article\/inheritance-cert-dongbu\.jpg)"/)?.[1];
  assert.ok(src && fs.existsSync(path.join(ROOT, "public", src)));
  assert.ok(template.includes('"who-does-what": <EvidenceFigure'));
  assert.ok(read("src/lib/local-landing/keyword-builder.ts").includes('id: "who-does-what"'), "사진을 붙일 섹션 id가 있어야 한다");
  assert.equal(template.match(/stackTables=\{isInheritanceLawyerPage\}/g)?.length, 2);
  assert.ok(blocks.filter((b) => b.kind === "table").every((b) => b.stack === true));
  // 같은 화면 틀을 쓰는 다른 업무 페이지의 표는 그대로 둔다
  assert.ok(read("src/components/naver-recovery/NaverRecoveryTargetView.tsx").includes('block.stack ? "table-stack " : ""'));
  assert.ok(read("src/app/globals.css").includes(".table-stack td[data-label]::before"));
});

test("핵심 근거 사진은 긴 화면을 한 번에 찍어도 빈칸이 되지 않는다", () => {
  assert.ok(read("src/components/trust/RecordZoom.tsx").includes('decoding={eager ? "sync" : "async"}'));
  assert.match(read("src/components/trust/EvidenceFigure.tsx"), /\n\s+eager\n/);
});

test("첫 화면: 도입 첫 문장을 떼어 내도 글이 빠지거나 바뀌지 않는다", () => {
  const lead = specialistRecoverySpec.lead[0];
  const sentences = splitSentences(lead);
  assert.ok(sentences.length >= 3);
  assert.equal(sentences.join(" "), lead);
  assert.ok(sentences[0].length <= 110, "제목 아래 한 문장은 휴대폰에서 네 줄 안이어야 한다");
  assert.ok(sentences[0].includes("안윤정 법무사"));
  const h1 = "부산 상속 법무사 안윤정, 상속등기·포기·한정승인 직접 상담";
  assert.equal(splitHeadline(h1).join(" "), h1);
});

test("첫 화면: 서류 네 장은 아래 큰 사진과 같은 순서다", () => {
  const photos = blocks.filter((b) => b.kind === "evidence").flatMap((b) => b.items);
  assert.deepEqual(specialistRecoverySpec.firstScreen.documents.map((d) => d.src), photos.map((p) => p.src));
  // 눌러서 이동한 사진이 고정 머리말에 가려지지 않아야 한다
  assert.match(read("src/components/naver-recovery/NaverRecoveryTargetView.tsx"), /id=\{`evidence-\$\{index \+ 1\}`\} className="section-anchor scroll-mt-/);
});

test("첫 화면: 답 문장 → 담당자 카드 → 선택지 → 사진 순서이고, 선택지는 아래 목록과 겹치지 않는다", () => {
  const code = read("src/components/inheritance/InheritanceFirstScreen.tsx");
  const order = ["<h1", "paragraphs={[answer]}", "<LawyerCard", "{choices}", "{photo}", "paragraphs={rest}"].map((s) => code.indexOf(s, code.indexOf("export function InheritanceFirstScreen")));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), order.join());
  assert.equal(FIRST_SCREEN_CHOICES.length, 4);
  assert.ok(read("src/components/inheritance/InheritanceChoiceCards.tsx").includes("!FIRST_SCREEN_HREFS.has(choice.href)"));
});

test("관련질문 칸에 뜨는 질문에 담당 쪽이 첫 문장으로 답한다(2026-12-31)", () => {
  // 네이버는 '상담 때 준비할 서류'의 답을 다옴의 다른 쪽(재산 유형 목록)에서 뽑아 갔다. 담당 쪽에 직접 답이 있어야 한다.
  const section = (id) => specialistRecoverySpec.sections.find((s) => s.id === id);
  for (const id of ["consult-docs", "verify", "lawyer-vs-attorney"]) {
    assert.ok(section(id).title.endsWith("?"), id);
    assert.equal(section(id).blocks[0].kind, "p", `${id}: 목록·표보다 답 문장이 먼저다`);
  }
  const scope = section("lawyer-vs-attorney").blocks[0].parts.join("");
  assert.ok(scope.includes("법무사법 제2조") && scope.includes("변호사법 제3조"));
  // 2027-01-02: '상담 시 준비할 서류'는 첫 문장이 답이고, 두 담당 쪽이 같은 문장을 쓰지 않는다
  const docs = section("consult-docs").blocks;
  assert.match(docs[0].parts[0], /^신분증과, .*상담을 시작할 수 있습니다\./);
  const ids = specialistRecoverySpec.sections.map((s) => s.id);
  assert.ok(ids.indexOf("lawyer-vs-attorney") === ids.indexOf("verify") + 1, "차이를 묻는 답은 확인할 점 바로 뒤에 둔다");
  const other = read("src/lib/local-landing/keyword-builder.ts");
  for (const sentence of splitSentences(docs[0].parts[0])) assert.ok(!other.includes(sentence), sentence);
  const procedure = specialistRecoverySpec.faqs.find((f) => f.question.includes("절차는 어떻게 되나요"));
  assert.ok(procedure.answer.includes("부산가정법원에는 지원이 없습니다"), "동부·서부지원에 낸다는 틀린 안내가 검색에 떠 있다");

  const builder = read("src/lib/local-landing/keyword-builder.ts");
  const lead = builder.match(/documentsLead:\s*"([^"]+)"/)?.[1] ?? "";
  assert.ok(/^부산 상속 법무사 상담에는 .*준비하시면 됩니다\./.test(lead));
  const template = read("src/components/page-data/PageDataTemplate.tsx");
  const at = template.indexOf("page.documentsLead ?");
  assert.ok(at > 0 && at < template.indexOf("items={page.documents}"), "답이 서류 목록보다 먼저 보여야 한다");
});

test("법무사 보수기준은 현행(2026-08-20 변경본)으로 안내한다", () => {
  for (const file of ["src/data/seo/cost-intent-modules.ts", "src/lib/local-landing/expansion/institutions.ts"]) {
    const code = read(file);
    assert.ok(!/2024(년 9월 12일|\. 9\. 12\.) 시행본/.test(code), `${file}: 옛 보수기준을 현행으로 적었다`);
    assert.ok(/2026(년 8월 20일|\. 8\. 20\.)/.test(code), file);
  }
});
