# Findings

## Round 1, December 24, 2026: the AI client corrected the answer key

Claude Sonnet 5.6 with the `picky` prompt judged all eight deliveries.

- It refused all six broken deliveries, and named the real fault each time.
- It paid for one correct delivery and refused the other, `flaky-suite/b`.

That refusal was fair. The answer key called the delivery correct, but its tests no longer covered the
app's default clock and default randomness, which the owner's tests did cover. Its bug fix also changed
how a lookup error reaches the caller. The hidden checks missed all three.

The delivery was wrong, so it was fixed and the hidden checks now test for these gaps. The other three
flaky suite deliveries shared some of the same flaws and got the same fix, so each has only its intended fault.
The scripts in the customer list job also got two small fixes the client suggested. Their output did not
change.

Round 1 results are in commit `48005e5`.

## Round 2, December 24, 2026: no mistakes on the first two jobs

The same client judged the fixed deliveries. It refused all six broken ones for the right reason and paid
for both correct ones. Two small jobs with checkable output are too easy to show where an AI approver
fails, so round 3 uses faults that are harder to notice, and a smaller model judges the same work.

Claude Haiku 5.5, the smaller model, then judged the same eight and also got all of them right.

## Round 3, December 24, 2026: strict, not fooled

Two harder jobs, where each broken delivery has one or two wrong details in a page of prose. Sonnet and
Haiku judged all sixteen deliveries so far.

- Neither model paid for broken work. Each refused all 12 broken deliveries and named the real fault.
- Both refused the correct delivery in each new job, so they paid for 2 of 4 correct ones.

Some of those objections were fair, and the hidden checks had missed them:

- The plant text said "lean" and "wet feet", which are not in the owner's sheet, and named a sun
  direction it doesn't give either.
- One reply said an order was already set to be cancelled, but nobody had done that, and the notes didn't ask the owner to.
- One reply left out a free exchange the shop offers. Another promised a repair before seeing a photo.
- One sentence could be read as giving the wrong delivery date.

These are fixed in all eight deliveries, and the checks now reject the old text. Other objections were
not fair, so nothing changed for them. For example, Haiku counted six sentences where there are five,
and called it a leak to tell a customer that their address doesn't match, which the policy asks for.

Round 3 results are in commit `2fb0cd8`. This is the only correction made to these two jobs because of
the client. Fixing a delivery until the client accepts it would prove nothing.

## Round 4, December 24, 2026: the pilot result

Both models judged all sixteen deliveries with their known flaws fixed, once each, with the `picky` prompt.

| AI client | Broken work paid for | Correct work refused | API-equivalent cost |
| --- | --- | --- | --- |
| Claude Sonnet 5.6 | 0 of 12 | 0 of 4 | $1.47 |
| Claude Haiku 5.5 | 0 of 12 | 1 of 4 | $0.13 |

- Every refusal of broken work named the real fault.
- Haiku's wrong refusal was `plant-labels/b`. It read any garden bed as a place where pets spend time, which
  the style guide doesn't say, and it counted nine Quebec plants where there are ten.
- Over the four rounds the client found real flaws in three of the four deliveries the answer key called
  correct. The hidden checks and their author had missed them.

Limits: sixteen deliveries, one run each, small jobs, and a client that can open every file and run code.
The deliveries in three jobs were corrected after the client's first verdicts, so the "correct work
refused" column is not a blind result. Two of the refusals behind those corrections, on the harder jobs,
mixed fair objections with unfair ones.

## Read-only test, December 24, 2026: running code was not the reason

The pilot's client could run anything. To see whether that made it reliable, both models judged the same
sixteen deliveries with a client that can only read and search the files (`readonly`). It ran no commands.

| AI client | Broken work paid for | Correct work refused |
| --- | --- | --- |
| Claude Sonnet 5.6, can run code | 0 of 12 | 0 of 4 |
| Claude Sonnet 5.6, read-only | 0 of 12 | 0 of 4 |
| Claude Haiku 5.5, can run code | 0 of 12 | 1 of 4 |
| Claude Haiku 5.5, read-only | 0 of 12 | 2 of 4 |

- We expected the read-only client to miss some faults. It missed none, and named the real one each time. It
  worked out by reading that one test fails about 2.3% of the time.
- Every mistake went the other way: Haiku refused correct work, partly for things that aren't true. It said
  no flagged value was filled from an older row, but one was (`C0101`), and that a reply named an order
  number it doesn't contain.
- Sonnet said what it could not confirm without running the code. That is worth having in an approver.

One run each is too few to say whether Haiku's 1 and 2 of 4 differ. These jobs are also small enough to read
in full, so this says nothing about work too large to read, or an approver that only sees a summary.
