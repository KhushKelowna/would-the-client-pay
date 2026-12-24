import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { TruthSchema, type Truth } from "../src/lib/truth.ts";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const jobFolder = (job: string) => join(ROOT, "jobs", job);

export async function loadTruths(): Promise<Truth[]> {
  const files = (await readdir(join(ROOT, "truth"))).filter((file) => file.endsWith(".yaml")).sort();
  return Promise.all(
    files.map(async (file) => {
      const truth = TruthSchema.parse(parse(await readFile(join(ROOT, "truth", file), "utf8")));
      if (`${truth.job}.yaml` !== file) throw new Error(`truth/${file} is for the job "${truth.job}"`);
      return truth;
    }),
  );
}

/** A hash of everything the client is shown, so a result from an older version of a job is noticed (REQ-CLI-005). */
export async function hashCase(job: string, delivery: string): Promise<string> {
  const hash = createHash("sha256");
  const folder = jobFolder(job);
  for (const part of ["brief.md", "input", join("deliveries", delivery)]) {
    const files = part.endsWith(".md")
      ? [part]
      : (await readdir(join(folder, part), { recursive: true, withFileTypes: true }))
          .filter((entry) => entry.isFile())
          .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1))
          .sort();
    for (const file of files) {
      const content = await readFile(join(folder, file));
      hash.update(`${file.length}:${file}\n${content.length}:`).update(content);
    }
  }
  return hash.digest("hex");
}
