# Flaky tests fixed

| Test | Why it was flaky | What I changed |
| --- | --- | --- |
| lists only open orders | It used orders left behind by the test before it, so it failed when run by itself. | Every test starts with no orders and adds its own. |
| an order due tomorrow has 1 day left | It built "tomorrow" in local time, but the app counts days in UTC. In Vancouver it failed every evening. | The test uses a fixed date, at the start and the end of the day. |
| everyone except the author can be picked | It relied on 12 random picks covering three people. About 1 run in 43 missed someone. | The test supplies the random numbers. |
| two orders in the same currency look the rate up once | The test's fake lookup took a random time, and the second order sometimes arrived before it finished. | The fake lookup answers straight away and the orders run one after the other, so timing no longer matters. |
| saves once after typing stops | It waited on the real clock with 1 ms to spare. | The test controls the clock. |

No test was removed, skipped or loosened. I didn't need to change anything in `src/`.
