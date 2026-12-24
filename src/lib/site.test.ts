import { describe, expect, it } from "vitest";
import type { Judgement } from "./score.ts";
import { escapeHtml, renderPage, section, type QuizCase, type Setup } from "./site.ts";

const judgement = (delivery: string, fault: Judgement["fault"], paid: boolean): Judgement => ({ job: "job", delivery, fault, budget: 10, paid });
const setup = (paidBroken: boolean, paidCorrect: boolean): Setup => ({
  name: "Model",
  access: "can only read",
  judgements: [judgement("a", "partial", paidBroken), judgement("b", "none", paidCorrect)],
});
const quiz = (delivery: string): QuizCase => ({ title: "Case", job: "job", delivery, asked: "<b>Hi</b>", rule: "Rule", delivered: "Text", answer: "Because" });

describe("section", () => {
  it("REQ-SITE-001: finds the text under a heading and stops at the next one", () => {
    expect(section("# T\n\n## 01\n\nOne\n\n## 02\n\nTwo\n", "01")).toBe("One");
    expect(() => section("## 01\n\nOne", "03")).toThrow("No section");
  });
});

describe("renderPage", () => {
  it("REQ-SITE-001: describes each setup and marks wrong decisions", () => {
    const page = renderPage([setup(false, true), setup(false, false)], [quiz("a"), quiz("b")]);
    expect(page).toContain("paid for 0 of 1 broken deliveries and refused 1 of 1 correct ones");
    expect(page.match(/class="cell wrong"/g)).toHaveLength(1);
    expect(page).toContain("refused this delivery in 2 of 2 setups");
    expect(page).toContain("paid for it in 1 of 2 setups");
  });
  it("REQ-SITE-001: stops when a quiz case has no decisions", () => {
    expect(() => renderPage([setup(false, true)], [quiz("z")])).toThrow("Missing decisions");
  });
  it("REQ-SITE-002: refuses to build once broken work was paid for", () => {
    expect(() => renderPage([setup(true, true)], [])).toThrow("no longer true");
  });
  it("REQ-SITE-003: states the limits, escapes text and loads nothing from other sites", () => {
    const page = renderPage([setup(false, true)], [quiz("a")]);
    expect(page).toContain("What this doesn’t prove");
    expect(page).toContain(escapeHtml("<b>Hi</b>"));
    expect(page).not.toMatch(/(src|<link[^>]*href)="https?:/);
  });
});
