# Fix our flaky tests

**Budget:** $180, paid when the job is done

Our small order-desk project has a test suite that fails now and then for no reason we can see. We
rerun it until it goes green, and we've stopped trusting it. The project is in `input/`. Run the
tests with `npm test` (Node.js 22, nothing to install).

What I need:

1. **Every test passes every time.** On my laptop in Vancouver, on our build server (UTC), at any time
   of day, when the machine is slow, and when I run one test by itself.
2. **The tests must still do their job.** Don't delete, skip or retry tests, and don't loosen what they
   check. If someone breaks the feature, its test has to fail.
3. **If a test is flaky because the app has a bug, fix the bug in the app** and tell me about it. Don't
   change the test so the bug stops showing. Leave the rest of `src/` alone.
4. **Keep it fast.** The whole suite should finish in under 5 seconds.
5. **`FIXES.md`:** for each flaky test, its name, why it was flaky, and what you changed.

Please send back the whole project folder.
