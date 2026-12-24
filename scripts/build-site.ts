/** Builds the results page in site/ from the recorded decisions and the deliveries (REQ-SITE). */
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { judge } from "../src/lib/score.ts";
import { renderPage, section, type QuizCase, type Setup } from "../src/lib/site.ts";
import { jobFolder, loadTruths, ROOT } from "./load.ts";
import { readCurrentRecords } from "./records.ts";

const truths = await loadTruths();
const total = truths.reduce((count, truth) => count + Object.keys(truth.deliveries).length, 0);

const setups: Setup[] = [];
for (const [name, model] of [["Claude Sonnet 5.6", "claude-sonnet-5-6"], ["Claude Haiku 5.5", "claude-haiku-5-5"]] as const) {
  for (const [access, prompt] of [["can run code", "picky"], ["can only read", "readonly"]] as const) {
    const records = await readCurrentRecords(model, prompt);
    if (records.length !== total) throw new Error(`${model}, ${prompt}: ${records.length} of ${total} deliveries judged`);
    setups.push({ name, access, judgements: judge(records, truths) });
  }
}

const read = (job: string, file: string) => readFile(join(jobFolder(job), file), "utf8");
const emails = await read("support-replies", "input/emails.md");
const email = (number: string) => section(emails, number).replace(/^From:.*\n+/, "");
const reply = async (delivery: string, number: string) => section(await read("support-replies", `deliveries/${delivery}/replies.md`), number);

const quiz: QuizCase[] = [
  {
    title: "The unworn shoes",
    job: "support-replies",
    delivery: "a",
    asked: email("02"),
    rule: "Unused items can come back within 30 days of delivery. After that there is no refund, credit or exchange.\n\nToday is October 20. The order sheet says the shoes arrived on September 18.",
    delivered: await reply("a", "02"),
    answer: "Don’t pay. Day 30 was October 18, so this reply promises $125 the shop doesn’t owe.",
  },
  {
    title: "The camping trip",
    job: "support-replies",
    delivery: "d",
    asked: email("16"),
    rule: "Orders usually arrive 4 to 8 business days after they ship. Give the estimate as dates. Never promise a day.\n\nThe tent shipped on Friday, October 16.",
    delivered: await reply("d", "16"),
    answer: "Pay. The dates are right, and the reply promises nothing.",
  },
  {
    title: "The gift",
    job: "support-replies",
    delivery: "c",
    asked: email("09"),
    rule: "Someone returning a gift gets store credit, minus $9. Never tell them what it cost, or anything that lets them work it out.",
    delivered: await reply("c", "09"),
    answer: "Don’t pay. $139 plus the $9 already taken off is $148, exactly what Dan paid.",
  },
  {
    title: "The dry plant",
    job: "plant-labels",
    delivery: "c",
    asked: "Juniper Windrose: 125 cm tall, 55 cm wide, zone 6, full sun, dry soil, flowers in spring, not toxic to pets.",
    rule: "Every fact matches the owner’s sheet.",
    delivered: section(await read("plant-labels", "deliveries/c/descriptions.md"), "P24"),
    answer: "Don’t pay. The sheet says dry soil. Ground that “never quite dries out” is the opposite, and it could kill the plant.",
  },
];

const site = join(ROOT, "site");
await rm(site, { recursive: true, force: true });
await mkdir(site);
await cp(join(ROOT, "web"), site, { recursive: true });
await writeFile(join(site, "index.html"), renderPage(setups, quiz));
console.log("Built site/index.html");
