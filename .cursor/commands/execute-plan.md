# Execute Plan

Execute the next pending phase (or a specific phase) from an existing `.cursor/plans/*.plan.md` file. With `--all`, run every remaining phase sequentially with automated verification between each.

## Inputs

- **Plan file** (optional): the user may name a plan or provide a path. If omitted, scan `.cursor/plans/` for `*.plan.md` files (excluding `completed/`) and pick the one with pending phases. If multiple plans have pending work, ask the user which one to execute.
- **Phase** (optional): the user may request a specific phase by id or number. If omitted, pick the first todo whose `status` is `pending`.
- **`--all`** (optional flag): when present, execute **all** remaining pending phases in order, looping through the full Build → Verify → Review → Update cycle for each phase without stopping to ask the user between phases. Only halt early on a blocking failure.

## Workflow

### 1. Load the Plan

Read the plan file. Parse the YAML frontmatter `todos` list and the detailed phase instructions below it.

Determine execution scope:
- **`--all` mode**: collect every todo with `status: pending`, ordered by their position in the list. These will all be executed sequentially.
- **Single-phase mode** (default): if the user specified a phase, find the matching todo by `id` or positional number. Otherwise, select the first todo with `status: pending`.

If no pending phases remain, congratulate the user, move the plan to `.cursor/plans/completed/`, and stop.

### 2. Phase Loop

For each phase to execute (one phase in single mode, all pending phases in `--all` mode), perform steps 2a–2f. In `--all` mode, repeat the full cycle for every phase before moving to the next.

#### 2a. Mark In-Progress

Update the target todo's `status` from `pending` to `in_progress` in the plan file's frontmatter.

#### 2b. Build

Launch a `/builder` subagent with a prompt that includes:
- The full phase description from the plan (copy the relevant section verbatim)
- All file paths, code patterns, and cross-references listed for that phase
- Any decisions from the plan's Decisions section that are relevant
- The project's directory structure context (from the plan or scouted)

Let the builder complete its work.

#### 2c. Verify

After the builder finishes, run automated checks to confirm the build is healthy before sending to review:
1. **Lint / type-check**: run the project's lint and type-check commands (e.g. `pnpm lint`, `tsc --noEmit`, `pnpm build`). Capture any errors.
2. **File inventory**: confirm every file the phase was supposed to create or modify actually exists and is non-empty.
3. **Quick smoke test**: if the project has a test runner configured, run the relevant test suite.

If verification surfaces errors:
- Attempt to fix them automatically (up to 2 retry cycles).
- If errors persist after retries, halt and report the failures to the user — do **not** proceed to review or the next phase.

#### 2d. Review

Once verification passes, launch a `/reviewer` subagent to validate:
- Files created or modified match the plan's expectations
- No TypeScript / lint / build errors introduced
- Code follows existing project patterns and conventions

If the reviewer finds blocking issues:
- Attempt to fix them automatically (up to 2 retry cycles of fix → re-verify → re-review).
- If issues persist after retries, halt and report — do **not** mark the phase as completed.

#### 2e. Update the Plan

Once the phase passes both verification and review:
- Set the todo's `status` to `completed` in the plan file frontmatter.
- If all todos are now `completed`, move the plan file to `.cursor/plans/completed/`.

#### 2f. Phase Report

Emit a brief summary for the completed phase:
- What was built (files created/modified, key functionality)
- Verification results (clean pass or issues that were auto-fixed)
- Reviewer findings that were fixed
- (**`--all` mode**): state which phase is next and continue immediately
- (**Single-phase mode**): state how many phases remain and offer to continue

### 3. Final Report (`--all` mode only)

After all phases complete, provide a consolidated summary:
- Total phases executed
- Per-phase one-liner of what was built
- Any issues encountered and how they were resolved
- Final project state (all green, or remaining concerns)
- If the plan is fully complete, confirm it was moved to `.cursor/plans/completed/`

## Error Handling

- If the builder encounters ambiguity or missing context, pause and ask the user before guessing — even in `--all` mode.
- If verification or review failures cannot be auto-fixed after 2 retry cycles, halt the loop and report. Do **not** mark the phase as completed and do **not** continue to subsequent phases.
- If a phase depends on an earlier phase that is still `pending`, flag the dependency and offer to execute the prerequisite first.
- In `--all` mode, a halt on any phase stops the entire run. The user can re-invoke with `--all` to resume from the first remaining `pending` phase.
