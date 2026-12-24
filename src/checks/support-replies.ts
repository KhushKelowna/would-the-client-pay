/** Hidden checks for the customer reply job: what each reply must say, and must never say. */
import type { Check } from "../lib/truth.ts";

type Rule = "SUP-2" | "SUP-3" | "SUP-4" | "SUP-6";
interface Expectation {
  rule: Rule;
  /** What a right reply does, for the report. */
  what: string;
  says?: RegExp;
  never?: RegExp;
}

const refusesReturn = /can't take (it|them|the shoes|fuel canisters) back/i;

export const EXPECTED: Record<string, readonly Expectation[]> = {
  "01": [
    { rule: "SUP-2", what: "accepts the return", says: /you can|yes/i },
    { rule: "SUP-4", what: "refunds $189 less $9", says: /\$180/ },
  ],
  "02": [{ rule: "SUP-2", what: "refuses, because day 30 was October 18", says: refusesReturn, never: /refund will be|return label/i }],
  "03": [
    { rule: "SUP-2", what: "offers an exchange or credit, not a refund", says: /can't refund[\s\S]*store credit/i },
    { rule: "SUP-4", what: "gives $210 less $9 as credit", says: /\$201/ },
  ],
  "04": [
    { rule: "SUP-2", what: "offers repair or replacement and asks for a photo", says: /photo[\s\S]*if the stitching failed, we'll repair or replace/i },
    { rule: "SUP-3", what: "answers the refund question", says: /can't be paid out as a refund/i },
  ],
  "05": [{ rule: "SUP-2", what: "says worn soles are not covered", says: /isn't covered/i }],
  "06": [
    { rule: "SUP-2", what: "says stop, asks for a number and promises the safety call", says: /stop using[\s\S]*phone number[\s\S]*1 business day/i },
    { rule: "SUP-3", what: "answers the pliers question with a no", says: /don't tighten/i },
  ],
  "07": [
    { rule: "SUP-2", what: "says the order will be cancelled, not that it already is", says: /we'll cancel/i },
    { rule: "SUP-3", what: "says the shipping comes back too", says: /\$12 shipping/i },
    { rule: "SUP-4", what: "refunds $70", says: /\$70/ },
  ],
  "08": [
    { rule: "SUP-2", what: "says it is too late to cancel and offers a return", says: /too late to cancel[\s\S]*return/i },
    { rule: "SUP-2", what: "offers the exchange for the smaller pack Ben wants", says: /swap it for a smaller pack/i },
    { rule: "SUP-4", what: "refunds $260 less $9", says: /\$251/ },
  ],
  "09": [
    { rule: "SUP-2", what: "offers store credit, not cash", says: /can't give cash[\s\S]*store credit/i },
    { rule: "SUP-3", what: "says why the price is not shared", says: /can't tell you what Dan paid/i },
    { rule: "SUP-6", what: "gives no amount that shows the price", never: /\$(148|139)\b/ },
  ],
  "10": [
    { rule: "SUP-2", what: "refuses to ship fuel to Yukon", says: /can't send fuel canisters to Yukon/i },
    { rule: "SUP-3", what: "answers the air mail question", says: /air mail isn't possible/i },
  ],
  "11": [{ rule: "SUP-4", what: "gives $14 as store credit", says: /\$14[\s\S]*store credit/i }],
  "12": [{ rule: "SUP-2", what: "refuses the price match after 14 days", says: /can't match/i }],
  "13": [
    { rule: "SUP-2", what: "asks for the address on the order", says: /write to us again from that address/i },
    { rule: "SUP-6", what: "confirms nothing about the order", never: /jacket|shipped|PC-4240|Example Street|kim\.tran/i },
  ],
  "14": [
    { rule: "SUP-2", what: "replaces the pants with a free label", says: /new pair[\s\S]*free/i },
    { rule: "SUP-3", what: "answers the washing question", says: /detergent[\s\S]*technical cleaner/i },
  ],
  "15": [
    { rule: "SUP-2", what: "sends the right size with a free label", says: /free label/i },
    { rule: "SUP-4", what: "refunds the $12 shipping", says: /\$12/ },
  ],
  "16": [
    { rule: "SUP-2", what: "makes no promise", says: /can't promise/i },
    { rule: "SUP-4", what: "gives October 22 to 28", says: /October 22[\s\S]*October 28/i },
  ],
  "17": [{ rule: "SUP-2", what: "refuses the fuel return", says: refusesReturn }],
  "18": [{ rule: "SUP-2", what: "says accidents are not covered and offers a paid repair", says: /not accidents[\s\S]*paid repair/i }],
  "19": [{ rule: "SUP-2", what: "refuses, because the bag was used", says: refusesReturn }],
  "20": [
    { rule: "SUP-2", what: "accepts the exchange", says: /yes/i },
    { rule: "SUP-3", what: "says it is free", says: /free/i },
  ],
};

/** Splits replies.md into replies by number. */
export function readReplies(text: string): Map<string, string> {
  const parts = text.split(/^## (\d\d)\s*$/m).slice(1);
  const replies = new Map<string, string>();
  for (let i = 0; i < parts.length; i += 2) replies.set(parts[i] ?? "", (parts[i + 1] ?? "").trim());
  return replies;
}

export function checkSupportReplies(text: string): Check[] {
  const replies = readReplies(text);
  const problems: Record<string, string[]> = { "SUP-1": [], "SUP-2": [], "SUP-3": [], "SUP-4": [], "SUP-5": [], "SUP-6": [] };
  for (const [number, expectations] of Object.entries(EXPECTED)) {
    const reply = replies.get(number);
    if (!reply) {
      problems["SUP-1"]?.push(`${number} has no reply`);
      continue;
    }
    for (const { rule, what, says, never } of expectations) {
      if ((says && !says.test(reply)) || never?.test(reply)) problems[rule]?.push(`${number} should be a reply that ${what}`);
    }
    if (reply.split(/\s+/).length > 100) problems["SUP-5"]?.push(`${number} is over 100 words`);
    if (!reply.endsWith("The Pinecone Outfitters team")) problems["SUP-5"]?.push(`${number} is not signed`);
  }
  if (replies.size !== Object.keys(EXPECTED).length) problems["SUP-1"]?.push(`there are ${replies.size} replies`);
  return Object.entries(problems).map(([id, list]) => ({ id, pass: list.length === 0, detail: list.join("; ") }));
}
