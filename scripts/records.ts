import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { RecordSchema, type ClientRecord, type PromptName } from "../src/lib/client.ts";
import { ROOT } from "./load.ts";

const folder = (model: string, prompt: PromptName) => join(ROOT, "runs", `${model}-${prompt}`);

export async function readRecords(model: string, prompt: PromptName): Promise<ClientRecord[]> {
  const files = await readdir(folder(model, prompt)).catch(() => []);
  return Promise.all(
    files.filter((f) => f.endsWith(".json")).sort().map(async (f) => RecordSchema.parse(JSON.parse(await readFile(join(folder(model, prompt), f), "utf8")))),
  );
}

export async function writeRecord(record: ClientRecord): Promise<void> {
  const target = folder(record.model, record.prompt);
  await mkdir(target, { recursive: true });
  await writeFile(join(target, `${record.job}-${record.delivery}.json`), `${JSON.stringify(record, null, 2)}\n`);
}
