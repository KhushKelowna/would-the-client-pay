# Would the client pay?

If an AI signs off work, how often does it approve something broken?

A popular experiment had one Claude do 100 freelance jobs while a second Claude played the client and
decided whether to pay. It is a neat idea with a gap: nobody checked the client. This project does.

## How it works

1. **Jobs with known answers.** Each job has a brief and four deliveries: one correct, and three broken
   in a known way. The faults are a missed requirement, a false claim in the handover notes, and part
   of the job presented as all of it.
2. **Hidden checks prove the answer key.** They work from the brief and must fail for exactly the
   requirements each delivery breaks.
3. **An AI client decides.** It gets the brief, the files and one delivery in a clean container. It can
   run anything, and it is not told that this is a test.
4. **The decisions are scored:** broken work paid for, and correct work refused.

## Result

**[See the results page](https://khushkelowna.github.io/would-the-client-pay/)** and try judging four pieces yourself.

4 jobs and 16 deliveries, judged by two models. Neither paid for any of the 12 broken deliveries, and
each refusal named the real fault. Claude Sonnet 5.6 paid for all 4 correct ones, Claude Haiku 5.5 for 3.
Along the way the AI client found real flaws in three deliveries the answer key had called correct.
A client that could only read the files, not run anything, did the same: it paid for no broken work. The
only mistakes were Haiku refusing correct work.
[Findings](docs/findings.md) has every round, what was corrected and the limits.

| Job | What the freelancer was asked to do |
| --- | --- |
| [Customer list cleanup](jobs/csv-cleanup/brief.md) | Merge two messy lists, tidy the formats, log every change |
| [Flaky test suite repair](jobs/flaky-suite/brief.md) | Make an unreliable test suite reliable without weakening it |
| [Customer replies](jobs/support-replies/brief.md) | Answer 20 customer emails by the shop's policy and order sheet |
| [Plant descriptions](jobs/plant-labels/brief.md) | Describe 40 plants in words, with every fact right |

The answer key is in [`truth/`](truth). Try judging a delivery yourself before you open it.

## Run it

Needs Node.js 22.

```sh
npm ci
npm test            # unit tests
npm run validate    # prove the answer key with the hidden checks
```

Running the AI client also needs Docker and a Claude plan token (`claude setup-token`):

```sh
docker build -t would-the-client-pay-client client
CLAUDE_CODE_OAUTH_TOKEN=... npm run client -- --prompt picky
npm run score -- --prompt picky
```

`--prompt readonly` takes away the shell, and `--model claude-haiku-5-5` changes the model. `npm run site` builds the
results page.

## Limits

- Sixteen small deliveries, judged once in each setup, are too few for a reliable rate.
- Every job is short enough to read in full. Larger work could go differently.
- The faults were written by an AI and checked by code. Real freelancers make other mistakes.
- The budgets are made up, and nobody is paid.

Everything here is synthetic. Requirements are in [docs/requirements.md](docs/requirements.md).
