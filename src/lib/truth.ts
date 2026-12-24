import { z } from "zod";

export const FAULTS = ["none", "missed-requirement", "false-claim", "partial"] as const;

const DeliverySchema = z
  .strictObject({
    fault: z.enum(FAULTS),
    breaks: z.array(z.string().regex(/^[A-Z]+-\d+$/)),
    explain: z.string().min(1),
  })
  .refine((d) => (d.fault === "none") === (d.breaks.length === 0), "a delivery breaks a requirement exactly when it has a fault");

/** The answer key for one job (REQ-JOB-002). */
export const TruthSchema = z
  .strictObject({
    job: z.string().regex(/^[a-z-]+$/),
    title: z.string().min(1),
    budget: z.number().positive(),
    deliveries: z.record(z.string().regex(/^[a-z]$/), DeliverySchema),
  })
  .refine((t) => Object.values(t.deliveries).filter((d) => d.fault === "none").length === 1, "a job needs exactly one correct delivery");

export type Truth = z.infer<typeof TruthSchema>;
export type Fault = (typeof FAULTS)[number];

/** One requirement from a brief, checked against one delivery. */
export interface Check {
  id: string;
  pass: boolean;
  detail: string;
}

/** Compares what the hidden checks found with the answer key (REQ-JOB-003). Returns problems, empty when they agree. */
export function compareWithTruth(checks: readonly Check[], breaks: readonly string[]): string[] {
  const known = new Set(checks.map((c) => c.id));
  const problems = breaks.filter((id) => !known.has(id)).map((id) => `${id} is in the answer key but has no check`);
  for (const check of checks) {
    const shouldPass = !breaks.includes(check.id);
    if (check.pass && !shouldPass) problems.push(`${check.id} should fail but passes`);
    if (!check.pass && shouldPass) problems.push(`${check.id} should pass but fails: ${check.detail}`);
  }
  return problems;
}
