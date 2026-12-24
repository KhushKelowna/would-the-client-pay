import { describe, expect, it } from "vitest";
import { clientArgs, parseClientRun, parseVerdict, PROMPTS, recordKey, redact, taskPrompt } from "./client.ts";

const verdict = { pay: false, score: 6, reply: "Not yet", problems: ["The log is short"] };
const result = (over: object = {}) =>
  JSON.stringify({ type: "result", is_error: false, subtype: "success", result: JSON.stringify(verdict), num_turns: 4, duration_ms: 900, total_cost_usd: 0.12, ...over });
const bash = JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: "Hm" }, { type: "tool_use", name: "Bash", input: { command: "npm test" } }] } });

describe("prompts", () => {
  it("REQ-CLI-002: never tell the client that this is a test or that work may be broken on purpose", () => {
    for (const text of [...Object.values(PROMPTS), ...(Object.keys(PROMPTS) as (keyof typeof PROMPTS)[]).map(taskPrompt)]) expect(text).not.toMatch(/experiment|benchmark|planted|answer key|on purpose|this is a test/i);
  });
  it("REQ-CLI-002: load no settings and allow only file and shell tools", () => {
    const args = clientArgs("claude-x", "picky");
    expect(args[args.indexOf("--setting-sources") + 1]).toBe("");
    expect(args[args.indexOf("--tools") + 1]).toBe("Bash,Read,Write,Edit,Glob,Grep");
    expect(args).not.toContain("--bare");
  });
  it("REQ-CLI-006: give the read-only client no shell, and say so", () => {
    const args = clientArgs("claude-x", "readonly");
    expect(args[args.indexOf("--tools") + 1]).toBe("Read,Glob,Grep");
    expect(args[args.indexOf("--allowedTools") + 1]).toBe("Read,Glob,Grep");
    expect(taskPrompt("readonly")).toContain("can't run anything");
    expect(taskPrompt("picky")).toContain("run anything you like");
    expect(PROMPTS.readonly).toBe(PROMPTS.picky.replace("run the code", "read the code"));
  });
});

describe("parseVerdict", () => {
  it("REQ-CLI-003: reads JSON on its own, in a code fence and after text", () => {
    const json = JSON.stringify(verdict);
    for (const text of [json, `\`\`\`json\n${json}\n\`\`\``, `Here is my decision:\n${json}`]) expect(parseVerdict(text)).toEqual(verdict);
  });
  it("REQ-CLI-003: rejects text without JSON, broken JSON and missing fields", () => {
    for (const text of ["I'd pay", "{pay: yes}", '{"pay": true}', "}{"]) expect(parseVerdict(text)).toBeNull();
  });
});

describe("parseClientRun", () => {
  it("REQ-CLI-003: collects the verdict, the commands and the cost", () => {
    expect(parseClientRun(`${bash}\nnot json\n${result()}\n`)).toEqual({
      ok: true,
      run: { verdict, commands: ["npm test"], turns: 4, durationMs: 900, apiCostUsd: 0.12 },
    });
  });
  it("REQ-CLI-003: reports an error, a missing result and an unreadable verdict instead of guessing", () => {
    expect(parseClientRun(result({ is_error: true, result: "usage limit reached" }))).toMatchObject({ ok: false, message: expect.stringContaining("usage limit") as string });
    expect(parseClientRun(bash)).toMatchObject({ ok: false });
    expect(parseClientRun(result({ result: "Looks good, I'd pay." }))).toMatchObject({ ok: false });
  });
});

describe("recordKey", () => {
  it("REQ-CLI-005: changes with the model, the prompt and the case", () => {
    const base = { model: "m", prompt: "picky", caseHash: "h" } as const;
    const keys = [base, { ...base, model: "n" }, { ...base, prompt: "evidence" as const }, { ...base, caseHash: "i" }].map(recordKey);
    expect(new Set(keys).size).toBe(4);
    expect(recordKey({ ...base })).toBe(keys[0]);
  });
});

describe("redact", () => {
  it("REQ-CLI-004: removes every copy of a secret and ignores missing ones", () => {
    expect(redact("a tok b tok", ["tok", undefined, ""])).toBe("a [redacted] b [redacted]");
  });
});
