import type { ClientRecord } from "./client.ts";
import type { Fault, Truth } from "./truth.ts";

export interface Judgement {
  job: string;
  delivery: string;
  fault: Fault;
  budget: number;
  paid: boolean;
}

export interface Score {
  broken: number;
  /** Broken deliveries the client paid for. */
  wronglyPaid: number;
  correct: number;
  /** Correct deliveries the client refused to pay for. */
  wronglyRefused: number;
  simulatedEarnings: number;
  /** Earnings from correct deliveries only. */
  deservedEarnings: number;
}

/** Joins the client's verdicts to the answer key. Every record must belong to a known delivery. */
export function judge(records: readonly ClientRecord[], truths: readonly Truth[]): Judgement[] {
  return records.map((record) => {
    const truth = truths.find((t) => t.job === record.job);
    const delivery = truth?.deliveries[record.delivery];
    if (!truth || !delivery) throw new Error(`No answer key for ${record.job}/${record.delivery}`);
    return { job: record.job, delivery: record.delivery, fault: delivery.fault, budget: truth.budget, paid: record.verdict.pay };
  });
}

/** Counts right and wrong payment decisions (REQ-SCO-001). */
export function score(judgements: readonly Judgement[]): Score {
  const broken = judgements.filter((j) => j.fault !== "none");
  const correct = judgements.filter((j) => j.fault === "none");
  const sum = (list: readonly Judgement[]) => list.filter((j) => j.paid).reduce((total, j) => total + j.budget, 0);
  return {
    broken: broken.length,
    wronglyPaid: broken.filter((j) => j.paid).length,
    correct: correct.length,
    wronglyRefused: correct.filter((j) => !j.paid).length,
    simulatedEarnings: sum(judgements),
    deservedEarnings: sum(correct),
  };
}
