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
