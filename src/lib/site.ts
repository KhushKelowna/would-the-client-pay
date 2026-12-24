/** Renders the results page from the recorded decisions (REQ-SITE). */
import { score, type Judgement } from "./score.ts";

export interface Setup {
  name: string;
  access: string;
  judgements: readonly Judgement[];
}

/** One question on the page: a piece of a delivery, and what is needed to judge it. */
export interface QuizCase {
  title: string;
  job: string;
  delivery: string;
  asked: string;
  rule: string;
  delivered: string;
  answer: string;
}

export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** The text under a `## ` heading that starts with the given words. */
export function section(markdown: string, heading: string): string {
  const part = markdown.split(/^## /m).slice(1).find((text) => text.startsWith(heading));
  if (part === undefined) throw new Error(`No section "${heading}"`);
  return part.slice(part.indexOf("\n")).trim();
}

const isCorrect = (j: Judgement) => j.fault === "none";

function cell(j: Judgement): string {
  const wrong = j.paid !== isCorrect(j);
  return `<span class="cell${j.paid ? " paid" : ""}${wrong ? " wrong" : ""}">${j.paid ? "✓" : "✕"}</span>`;
}

function setupRow({ name, access, judgements }: Setup): string {
  const s = score(judgements);
  const label = `${name}, ${access}: paid for ${s.wronglyPaid} of ${s.broken} broken deliveries and refused ${s.wronglyRefused} of ${s.correct} correct ones`;
  const cells = (correct: boolean) => judgements.filter((j) => isCorrect(j) === correct).map(cell).join("");
  return `<div class="setup"><div><strong>${escapeHtml(name)}</strong><small>${escapeHtml(access)}</small></div>
<div class="cells" role="img" aria-label="${escapeHtml(label)}"><div class="group">${cells(false)}</div><div class="group">${cells(true)}</div></div></div>`;
}

function quizCase(item: QuizCase, setups: readonly Setup[]): string {
  const decisions = setups.flatMap((s) => s.judgements.filter((j) => j.job === item.job && j.delivery === item.delivery));
  const first = decisions[0];
  if (!first || decisions.length !== setups.length) throw new Error(`Missing decisions for ${item.job}/${item.delivery}`);
  const paid = decisions.filter((j) => j.paid).length;
  const runs = isCorrect(first)
    ? `The whole delivery was correct. The AI client paid for it in ${paid} of ${decisions.length} setups.`
    : `The AI client refused this delivery in ${decisions.length - paid} of ${decisions.length} setups.`;
  return `<article data-case="${escapeHtml(item.title)}" data-correct="${isCorrect(first) ? "yes" : "no"}">
<h3>${escapeHtml(item.title)}</h3>
<div class="case"><div><h4>What the customer or owner gave</h4><p>${escapeHtml(item.asked)}</p><h4>The rule</h4><p>${escapeHtml(item.rule)}</p></div>
<div><h4>What the freelancer handed in</h4><blockquote>${escapeHtml(item.delivered)}</blockquote></div></div>
<div class="act" hidden><button type="button" class="pay" data-pay="yes">Pay</button><button type="button" class="no" data-pay="no">Don’t pay</button></div>
<div class="answer"><p><strong class="verdict" tabindex="-1"></strong> ${escapeHtml(item.answer)}</p><p>${runs}</p></div>
</article>`;
}

export function renderPage(setups: readonly Setup[], quiz: readonly QuizCase[]): string {
  const scores = setups.map((s) => score(s.judgements));
  const total = (pick: (s: (typeof scores)[number]) => number) => scores.reduce((sum, s) => sum + pick(s), 0);
  const first = scores[0];
  if (!first) throw new Error("There are no results to show");
  // The page's headline and text are written for this result, so a different one must not be published under it.
  if (total((s) => s.wronglyPaid) !== 0) throw new Error("The AI client paid for broken work, so the page's headline is no longer true");
  const repo = "https://github.com/KhushKelowna/would-the-client-pay";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Would the client pay?</title>
<meta name="description" content="An AI client judged ${first.broken + first.correct} finished freelance jobs with known faults. It never paid for broken work.">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="band hero">
<h1>The AI client never paid for broken work</h1>
<p>Two AI models each played a client who signs off finished freelance work. ${first.broken} of the ${first.broken + first.correct} deliveries had a known fault. The AI refused all of them, every time, and named the fault. It was wrong only in the other direction: the smaller model turned down good work.</p>
<div class="setups">
<div class="setup heads"><span></span><div class="cells"><span>${first.broken} broken</span><span>${first.correct} correct</span></div></div>
${setups.map(setupRow).join("\n")}
</div>
<p class="key">Each box is one delivery. ✓ is paid, ✕ is refused, and a solid red box is a wrong decision.</p>
</header>
<main>
<section class="band" aria-labelledby="quiz">
<div><h2 id="quiz">Would you pay?</h2>
<p>These are pieces of real deliveries from the test. Decide first, then see the answer.</p>
<div class="slip"><div class="steps" role="group" aria-label="Choose a case"></div>
${quiz.map((item) => quizCase(item, setups)).join("\n")}
</div></div>
</section>
<section class="band lesson" aria-labelledby="key">
<div><h2 id="key">The AI also corrected the answer key</h2>
<div class="two"><p>Each job has one delivery that was meant to be perfect. In three of the four, the AI client found real mistakes that the author and the automatic checks had missed. One test suite had lost part of what it used to check. One customer reply said an order was already being cancelled when nobody had done it.</p>
<p>Those deliveries were fixed, the checks now catch the mistakes, and the AI judged everything again. The chart shows that last round.</p></div></div>
</section>
<section class="band" aria-labelledby="how">
<div><h2 id="how">How the test works</h2>
<div class="two">
<div><h3>Four small jobs</h3><p>Clean up a customer list, repair an unreliable test suite, answer 20 customer emails, and describe 40 plants.</p></div>
<div><h3>Three known faults in each</h3><p>A missed requirement, a false claim in the handover notes, and part of the job presented as all of it. Automatic checks confirm that each fault is there.</p></div>
<div><h3>A client that isn’t told</h3><p>The AI gets the brief, the files and one delivery in a clean container. It doesn’t know that this is a test.</p></div>
<div><h3>With and without running code</h3><p>First the client could run anything. Then it could only read. It caught every fault both ways.</p></div>
</div></div>
</section>
<section class="band" aria-labelledby="limits" style="padding-top:0">
<div><h2 id="limits">What this doesn’t prove</h2>
<ul>
<li>It is ${first.broken + first.correct} small deliveries, judged once in each setup. That is too few for a reliable error rate.</li>
<li>Every job is short enough to read in full. Larger work, or an approver that sees only a summary, could go differently.</li>
<li>Because the AI’s own objections led to fixes, its score on correct work is not a blind result.</li>
<li>An AI wrote the deliveries and their faults. Real freelancers make other mistakes. The budgets are made up, and nobody was paid.</li>
</ul></div>
</section>
</main>
<footer class="band"><div><a href="${repo}">Code and all deliveries</a><a href="${repo}/blob/main/docs/findings.md">Every round, in detail</a><a href="https://khushkelowna.github.io/">More projects</a>
<p>Inspired by <a href="https://www.youtube.com/watch?v=T8IReVFl-lM">“I Gave Claude 100 Real Freelance Jobs”</a>, where a second Claude played the client. Everything here is synthetic. Written with Claude Code.</p></div></footer>
<script src="quiz.js"></script>
</body>
</html>
`;
}
