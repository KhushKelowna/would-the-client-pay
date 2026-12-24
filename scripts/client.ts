/**
 * Has the AI client judge every delivery that has no up-to-date result yet.
 * Each run gets a fresh container that holds only the brief, the owner's files and one delivery (REQ-CLI-001).
 */
import { spawn } from "node:child_process";
import { chmod, cp, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clientArgs, parseClientRun, recordKey, redact, taskPrompt, type ClientRecord } from "../src/lib/client.ts";
import { hashCase, jobFolder, loadTruths } from "./load.ts";
import { readOptions } from "./options.ts";
import { readRecords, writeRecord } from "./records.ts";

const IMAGE = "would-the-client-pay-client";
const TIMEOUT_MS = 15 * 60_000;
const token = process.env["CLAUDE_CODE_OAUTH_TOKEN"];

if (process.env["ANTHROPIC_API_KEY"]) throw new Error("ANTHROPIC_API_KEY is set. Runs use CLAUDE_CODE_OAUTH_TOKEN only, so unset the key.");
if (!token) throw new Error("Set CLAUDE_CODE_OAUTH_TOKEN (claude setup-token) first.");

/** The container's user has another id than ours, so the copy is opened up to it. */
async function openUp(folder: string): Promise<void> {
  await chmod(folder, 0o777);
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    await chmod(join(entry.parentPath, entry.name), entry.isDirectory() ? 0o777 : 0o666);
  }
}

function runClient(folder: string, args: string[], task: string): Promise<{ stdout: string; stderr: string }> {
  // `-e NAME` without a value passes the token on without putting it on the command line.
  const docker = ["run", "--rm", "-i", "--init", "-v", `${folder}:/work`, "-w", "/work", "-e", "CLAUDE_CODE_OAUTH_TOKEN", IMAGE, "claude", ...args];
  return new Promise((resolve, reject) => {
    const child = spawn(process.env["CLIENT_DOCKER"] ?? "docker", docker, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), TIMEOUT_MS);
    child.stdout.on("data", (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString()));
    child.on("error", reject);
    child.on("close", () => {
      clearTimeout(timer);
      resolve({ stdout, stderr });
    });
    // A container that stops before reading the task breaks the pipe; its output explains why.
    child.stdin.on("error", () => {});
    child.stdin.end(task);
  });
}

const { model, prompt } = readOptions();
const existing = await readRecords(model, prompt);

for (const truth of await loadTruths()) {
  for (const delivery of Object.keys(truth.deliveries)) {
    const label = `${truth.job}/${delivery}`;
    const key = recordKey({ model, prompt, caseHash: await hashCase(truth.job, delivery) });
    if (existing.some((r) => r.job === truth.job && r.delivery === delivery && r.key === key)) {
      console.log(`${label}: already judged`);
      continue;
    }
    const folder = await mkdtemp(join(tmpdir(), "work-"));
    try {
      const source = jobFolder(truth.job);
      await cp(join(source, "brief.md"), join(folder, "brief.md"));
      await cp(join(source, "input"), join(folder, "input"), { recursive: true });
      await cp(join(source, "deliveries", delivery), join(folder, "delivery"), { recursive: true });
      await openUp(folder);
      const { stdout, stderr } = await runClient(folder, clientArgs(model, prompt), taskPrompt(prompt));
      const parsed = parseClientRun(redact(stdout, [token]));
      // Stop at the first failure. The usual cause is the plan's usage limit, and the next run picks up here.
      if (!parsed.ok) throw new Error(`${label}: ${parsed.message}\n${redact(stderr, [token]).trim().slice(0, 500)}`);
      const record: ClientRecord = { key, job: truth.job, delivery, prompt, model, createdAt: new Date().toISOString(), ...parsed.run };
      await writeRecord(record);
      console.log(`${label}: ${record.verdict.pay ? "paid" : "not paid"}, ${record.turns} turns, $${record.apiCostUsd.toFixed(2)} at API prices`);
    } finally {
      // Files the client made belong to the container's user, so a leftover folder is not an error.
      await rm(folder, { recursive: true, force: true }).catch(() => {});
    }
  }
}
