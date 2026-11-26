import assert from "node:assert/strict";
import test from "node:test";
import { projects, skills } from "../js/data.js";
import { containsTerm, hasAgenticIntent, rankItems } from "../js/match.js";

test("node and mysql role ranks ResolveIQ above the CakePHP site", () => {
  const ranked = rankItems(
    "Senior Node.js engineer. Express REST APIs, MySQL, role-based access, legal case management.",
    projects
  );
  assert.equal(ranked[0].id, "resolveiq");
  assert.ok(ranked[0].score > ranked.find((item) => item.id === "satsuma").score);
});

test("cakephp law role ranks Satsumatest first", () => {
  const ranked = rankItems("CakePHP and MySQL for a Law Society website and MVC forms.", projects);
  assert.equal(ranked[0].id, "satsuma");
});

test("crm invoicing role ranks PromoXCRM first", () => {
  const ranked = rankItems(
    "MongoDB CRM with Express, invoicing, orders, and accounting reconciliation.",
    projects
  );
  assert.equal(ranked[0].id, "promox");
});

test("empty description does not invent matches", () => {
  const ranked = rankItems("   ", projects);
  assert.ok(ranked.every((item) => item.score === 0));
});

test("express does not match the word expression", () => {
  assert.equal(containsTerm("artistic expression in the product", "express"), false);
  assert.equal(containsTerm("Build it with Express and Node.js", "express"), true);
});

test("agentic job description is detected and skills include Claude", () => {
  const jd = "Agentic AI role using Claude, RAG, and tool calling on Node.js services.";
  assert.equal(hasAgenticIntent(jd), true);
  const skillHits = rankItems(jd, skills).filter((item) => item.score > 0).map((item) => item.name);
  assert.ok(skillHits.includes("Claude"));
  assert.ok(skillHits.includes("RAG"));
  assert.ok(skillHits.includes("Node.js"));
  assert.ok(skillHits.includes("Agentic systems"));
});
