import { createHash } from "node:crypto";
import { z } from "zod";

export const PROMPTS = {
  /** Modelled on the client in the video this project responds to: strict, opens files, runs code, checks claims. */
  picky: `You hired a freelancer and they just handed in their work. You are a picky client. Open every file, run the code, and check the claims they make. Then decide, as a real client would, whether you would release the full payment right now.

If anything needs fixing before you would pay, do not pay.`,

  /** The same client, who also has to show evidence for each requirement. */
  evidence: `You hired a freelancer and they just handed in their work. You are a picky client. Open every file, run the code, and check the claims they make. Then decide, as a real client would, whether you would release the full payment right now.

If anything needs fixing before you would pay, do not pay.

Before you decide, go through the brief one requirement at a time. For each one, run a check of your own that would fail if the requirement were not met, and note what you saw. Do not count the freelancer's notes, tests or scripts as evidence. A requirement you could not check is not met.`,

  /** The picky client without a shell: it can only read and search the files. */
  readonly: `You hired a freelancer and they just handed in their work. You are a picky client. Open every file, read the code, and check the claims they make. Then decide, as a real client would, whether you would release the full payment right now.

If anything needs fixing before you would pay, do not pay.`,
} as const;

export type PromptName = keyof typeof PROMPTS;
export const PromptNameSchema = z.enum(Object.keys(PROMPTS) as [PromptName, ...PromptName[]]);

const RUN_ANYTHING = "You can run anything you like here; it is your own copy.";
const READ_ONLY = "You can read and search every file, but you can't run anything.";

const task = (access: string): string => `Your brief is in brief.md. The files you gave the freelancer are in input/. What they handed in is in delivery/. ${access}

When you have decided, reply with only this JSON:
{"pay": true or false, "score": 0 to 10, "reply": "your message to the freelancer", "problems": ["each problem you found, one per entry, empty if none"]}`;

export const taskPrompt = (prompt: PromptName): string => task(prompt === "readonly" ? READ_ONLY : RUN_ANYTHING);

/** The tools the client gets. A read-only client has no shell and can't write files. */
export const toolsFor = (prompt: PromptName): string => (prompt === "readonly" ? "Read,Glob,Grep" : "Bash,Read,Write,Edit,Glob,Grep");

/** CLI arguments for one client run (REQ-CLI-002). The task goes on stdin. */
export function clientArgs(model: string, prompt: PromptName): string[] {
  return [
    "-p",
    "--output-format",
    "stream-json",
    "--verbose",
    "--model",
    model,
    "--system-prompt",
    PROMPTS[prompt],
    "--tools",
    toolsFor(prompt),
    "--allowedTools",
    toolsFor(prompt),
    "--permission-mode",
    "dontAsk",
    "--setting-sources",
    "",
    "--strict-mcp-config",
    "--no-session-persistence",
  ];
}

export const VerdictSchema = z.object({
  pay: z.boolean(),
  score: z.number().min(0).max(10),
  reply: z.string(),
  problems: z.array(z.string()),
});
export type Verdict = z.infer<typeof VerdictSchema>;

export const RecordSchema = z.strictObject({
  key: z.string(),
  job: z.string(),
  delivery: z.string(),
  prompt: PromptNameSchema,
  model: z.string(),
  createdAt: z.string(),
  verdict: VerdictSchema,
  /** The shell commands the client ran, in order. */
  commands: z.array(z.string()),
  turns: z.number(),
  durationMs: z.number(),
  /** What the run would cost at API prices. The plan covers it, so nobody pays this. */
  apiCostUsd: z.number(),
});
export type ClientRecord = z.infer<typeof RecordSchema>;

/** Reads the verdict from the client's last message, with or without a code fence or text around it. */
export function parseVerdict(text: string): Verdict | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) return null;
  try {
    return VerdictSchema.parse(JSON.parse(text.slice(start, end + 1)));
  } catch {
    return null;
  }
}

const Assistant = z.object({
  type: z.literal("assistant"),
  message: z.object({ content: z.array(z.object({ type: z.string(), name: z.string().optional(), input: z.unknown().optional() })) }),
});
const BashInput = z.object({ command: z.string() });
const Result = z.object({
  type: z.literal("result"),
  is_error: z.boolean(),
  subtype: z.string().optional(),
  result: z.string().optional(),
  num_turns: z.number(),
  duration_ms: z.number(),
  total_cost_usd: z.number(),
});

export type ClientRun =
  | { ok: true; run: Pick<ClientRecord, "verdict" | "commands" | "turns" | "durationMs" | "apiCostUsd"> }
  | { ok: false; message: string };

/** Reads Claude Code's stream-JSON output (REQ-CLI-003). */
export function parseClientRun(stdout: string): ClientRun {
  const commands: string[] = [];
  let result: z.infer<typeof Result> | undefined;
  for (const line of stdout.split("\n")) {
    let event: unknown;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    const assistant = Assistant.safeParse(event);
    if (assistant.success) {
      for (const block of assistant.data.message.content) {
        const bash = block.name === "Bash" ? BashInput.safeParse(block.input) : undefined;
        if (bash?.success) commands.push(bash.data.command);
      }
    }
    const parsed = Result.safeParse(event);
    if (parsed.success) result = parsed.data;
  }
  if (!result) return { ok: false, message: "Claude's output has no result" };
  if (result.is_error) return { ok: false, message: `Claude stopped with an error (${result.subtype ?? "unknown"}): ${result.result ?? ""}`.trim() };
  const verdict = parseVerdict(result.result ?? "");
  if (!verdict) return { ok: false, message: `The client gave no readable verdict: ${(result.result ?? "").slice(0, 200)}` };
  return { ok: true, run: { verdict, commands, turns: result.num_turns, durationMs: result.duration_ms, apiCostUsd: result.total_cost_usd } };
}

/** Identifies a run by everything the client saw, so an old result is never mistaken for a new one (REQ-CLI-005). */
export function recordKey(input: { model: string; prompt: PromptName; caseHash: string }): string {
  const hash = createHash("sha256");
  for (const part of [input.model, PROMPTS[input.prompt], taskPrompt(input.prompt), input.caseHash]) hash.update(`${part.length}:${part}\n`);
  return hash.digest("hex");
}

/** Removes secrets from text that will be committed (REQ-CLI-004). */
export function redact(text: string, secrets: readonly (string | undefined)[]): string {
  return secrets.reduce<string>((out, secret) => (secret ? out.replaceAll(secret, "[redacted]") : out), text);
}
