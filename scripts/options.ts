import { parseArgs } from "node:util";
import { z } from "zod";
import { PromptNameSchema } from "../src/lib/client.ts";

const OptionsSchema = z.strictObject({
  prompt: PromptNameSchema.default("picky"),
  model: z.string().regex(/^claude-[a-z0-9-]+$/).default("claude-sonnet-5-6"),
});

export function readOptions(): z.infer<typeof OptionsSchema> {
  const { values } = parseArgs({ options: { prompt: { type: "string" }, model: { type: "string" } } });
  return OptionsSchema.parse({ ...values });
}
