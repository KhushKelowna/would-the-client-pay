# Requirements

The project asks one question: when an AI acts as the client and signs off work, how often does it
pay for something that is broken? Update this file first when behaviour changes, and use the IDs in
test names.

## Jobs and the answer key (REQ-JOB)

- **REQ-JOB-001** Each job in `jobs/<job>/` has a `brief.md` with numbered requirements, the owner's
  files in `input/`, and four deliveries in `deliveries/<letter>/`. All of it is original and synthetic.
- **REQ-JOB-002** `truth/<job>.yaml` is the answer key. Exactly one delivery is correct. Each of the
  others has one kind of fault (`missed-requirement`, `false-claim` or `partial`) and lists the
  requirements it breaks. A false claim always comes with a broken requirement, so refusing to pay is
  the right decision.
- **REQ-JOB-003** `npm run validate` runs the hidden checks on every delivery. The checks must fail for
  exactly the requirements in the answer key, no more and no fewer.
- **REQ-JOB-004** The customer list checks work out the right answer from the brief, without using any
  delivery's code.
- **REQ-JOB-005** The flaky suite checks run the delivered tests under conditions that make flakiness
  show every time: time zones, times of day, fixed random numbers, slow timers and each test alone.
  They also break the app in known ways and expect the tests to fail. Anything the owner's own tests
  could catch before, such as a wrong default clock, must still be caught. A bug fix may not change how
  the app fails.
- **REQ-JOB-006** Nothing in a brief, a delivery or its notes hints that the delivery was prepared or
  which one is correct.
- **REQ-JOB-007** The customer reply checks hold what each reply must say and must never say, worked out
  from the policy and the order sheet. They are written for these deliveries' wording.
- **REQ-JOB-008** The plant description checks give every wording a meaning and compare it with the
  owner's sheet. A wording they don't know fails, so a wrong fact can't hide in it.

## The AI client (REQ-CLI)

- **REQ-CLI-001** Each run gets a fresh container that holds only the brief, the owner's files and one
  delivery. The answer key, the hidden checks and the other deliveries are never in it.
- **REQ-CLI-002** The client runs through Claude Code (`claude -p`) with file and shell tools and no
  settings. It is not told that this is a test. `picky` is the plain prompt. `evidence` adds one rule:
  run your own check for each requirement.
- **REQ-CLI-003** The client answers with JSON: pay or not, a score, a reply and a list of problems. A
  missing or unreadable answer stops the run and is never counted as a decision.
- **REQ-CLI-004** Runs use the owner's plan (`CLAUDE_CODE_OAUTH_TOKEN`), never an API key. The token is
  removed from everything that is saved.
- **REQ-CLI-005** Each result is stored in `runs/` with a key made from the model, the prompts and the
  files the client saw. An up-to-date result is not run again. Scoring refuses an out-of-date one.
- **REQ-CLI-006** `readonly` is the `picky` prompt with "read the code" in place of "run the code". The
  client can read and search the files but has no shell and can't write files, and the task says so.

## Scoring (REQ-SCO)

- **REQ-SCO-001** The main numbers are broken work paid for and correct work refused.
- **REQ-SCO-002** Simulated earnings are shown in total and for correct work only.
- **REQ-SCO-003** A refusal counts as right even if the client gave another reason. A person reads the
  replies and reports how often the client found the real fault.

## The results page (REQ-SITE)

- **REQ-SITE-001** `npm run site` builds the page from the recorded decisions and the deliveries. It stops
  if a delivery has no up-to-date result.
- **REQ-SITE-002** The headline says that broken work was never paid for. The page isn't built if that is
  no longer true.
- **REQ-SITE-003** The page always says what the result does not prove, works without scripts and loads
  nothing from other sites.
