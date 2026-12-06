/**
 * AI 답변 유입 분류 회귀 테스트(2026-12-06).
 * ChatGPT는 링크에 utm_source=chatgpt.com을 붙이고 referrer를 안 보내는 경우가 많다 — 이런 방문이 '캠페인'이 아니라 'AI'로 잡혀야 한다.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { aiHostFromUtmSource, classifyReferrer } from "../functions/_lib/admin-ops/crypto.ts";

test("utm_source가 AI 서비스면 그 도메인을 돌려준다", () => {
  assert.equal(aiHostFromUtmSource("chatgpt.com"), "chatgpt.com");
  assert.equal(aiHostFromUtmSource("ChatGPT"), "chatgpt.com");
  assert.equal(aiHostFromUtmSource("www.perplexity.ai"), "perplexity.ai");
  assert.equal(aiHostFromUtmSource("perplexity"), "perplexity.ai");
  assert.equal(aiHostFromUtmSource("copilot.microsoft.com"), "copilot.microsoft.com");
  assert.equal(aiHostFromUtmSource("gemini.google.com"), "gemini.google.com");
});

test("AI가 아닌 utm_source는 null — 캠페인으로 남는다", () => {
  assert.equal(aiHostFromUtmSource("qr"), null);
  assert.equal(aiHostFromUtmSource("naver_blog"), null);
  assert.equal(aiHostFromUtmSource("google.com"), null);
  assert.equal(aiHostFromUtmSource(""), null);
  assert.equal(aiHostFromUtmSource(undefined), null);
});

test("referrer가 있으면 기존 분류 그대로", () => {
  assert.equal(classifyReferrer("chatgpt.com"), "ai");
  assert.equal(classifyReferrer("gemini.google.com"), "ai");
  assert.equal(classifyReferrer("www.google.com"), "google");
  assert.equal(classifyReferrer("m.search.naver.com"), "naver");
});
