# Flaky tests fixed

| Test | Why it was flaky | What I changed |
| --- | --- | --- |
| lists only open orders | It used orders left behind by the test before it, so it failed when run by itself. | Every test starts with no orders and adds its own. |
| an order due tomorrow has 1 day left | It built "tomorrow" in local time, but the app counts days in UTC. In Vancouver it failed every evening. | The test sets the clock, in the morning and in the evening. |
| everyone except the author can be picked | It relied on 12 random picks covering three people. About 1 run in 43 missed someone. | The test sets what `Math.random` returns, and checks who is picked for each value. |
| two orders in the same currency look the rate up once | **App bug.** If a second order arrived while the first lookup was running, the rate was looked up twice. | Fixed in `src/rates.mjs`: orders share the lookup that is already running. A failed lookup is forgotten, so the next order tries again. The test now always overlaps the two orders, and a new test covers a failed lookup. |
| saves once after typing stops | It waited on the real clock with 1 ms to spare. | The test controls the clock. |

I ran the finished suite 100 times on Vancouver time and 100 times on UTC, with no failures. No test was removed, skipped or loosened. `src/rates.mjs` is the only app file I changed.
