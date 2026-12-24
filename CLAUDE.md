# would-the-client-pay

Tests whether an AI can be trusted to approve finished work, written with Claude Code. An AI client
judges freelance-style deliveries whose faults are known, and its payment decisions are compared with
the answer key.

## Source of truth

- `docs/requirements.md` holds the requirements (`REQ-JOB`, `REQ-CLI`, `REQ-SCO`, `REQ-SITE`). Update it first when
  behaviour changes, and reference the IDs in test names.
- `truth/` is the answer key. `npm run validate` proves it against the hidden checks in `src/checks/`.

## Rules for the experiment

- Never change a delivery, a brief or the answer key because of what the AI client decided, unless the
  hidden checks or the brief were wrong. Say so in the PR, and run the client again.
- Never put a hint about the fault in a delivery, its notes or its folder name (REQ-JOB-006).
- Never edit files in `runs/` by hand. They come from `npm run client`.
- Everything is synthetic. Don't copy real job posts, and never add real company data.

## Stack

- TypeScript (strict, ES modules, run with `tsx`), Vitest, ESLint, `yaml`, `zod`. Node 22+.
- Pure logic goes in `src/lib/` with no file, network or model access, and has unit tests. Hidden checks
  are in `src/checks/`; only `run.ts` there touches files. Scripts stay thin.
- The jobs in `jobs/` are plain JavaScript and are left out of linting, because they are test material.
- No `any`. Validate all external input with zod at the boundary.

## Models and cost

- Model calls go through `claude -p` with `CLAUDE_CODE_OAUTH_TOKEN`. Never use `ANTHROPIC_API_KEY` or a
  paid API, and never pass `--bare`.
- Pull request CI never calls a model. A label such as `client-picky` or `client-picky-haiku` on a pull request
  runs the client on deliveries without an up-to-date result and commits the results.

## Commands

- `npm run lint` / `npm run typecheck` / `npm test` / `npm run validate` before every commit.
- `npm run site` builds the results page into `site/` from `runs/`. Its styles and script are in `web/`.
- `npm run client -- --prompt picky --model claude-sonnet-5-6` needs Docker and the token.
- `npm run score -- --prompt picky --model claude-sonnet-5-6`

## Git workflow

- One milestone per branch and PR. Small Conventional Commits. Keep the `Co-Authored-By: Claude` trailer.
- PR descriptions list the requirement IDs covered and how the change was verified.

## Where Claude should ask instead of guessing

- New dependencies, a paid service, or changing the client prompts once results exist.
