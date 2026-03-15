# Plan Feature

Build an implementation plan for the requested feature using the scout and architect subagents.

## Workflow

### 1. Scout (parallel)

Launch 2-3 `/scout` subagents in parallel targeting different areas of the codebase:
- **Data scout**: search `data/` and Python `*.py` files for relevant schemas, computed fields, and logic
- **UI scout**: search `dashboard/src/` for related components, pages, hooks, and lib utilities
- **Integration scout** (if needed): search `dashboard/src/types/`, `dashboard/src/data/`, `dashboard/src/lib/` for shared interfaces and utilities

Each scout should know what feature is being planned so it can focus its search.

### 2. Architect

Once all scouts return, launch the `/architect` subagent with:
- The feature description
- All scout findings (paste the full results)

The architect will return an approach, file list, phase breakdown, decisions, and data flow.

### 3. Write the Plan

Using the architect's output, create a plan file at `.cursor/plans/<kebab-slug>.plan.md` with this format:

```yaml
---
name: Feature Name
overview: 1-2 sentence summary
todos:
  - id: phase-id
    content: "Phase N: description"
    status: pending
isProject: false
---
```

Below the frontmatter, write the full implementation plan with:
- Decisions section
- Phase-by-phase instructions (detailed enough for the `/builder` subagent to execute)
- File paths and code patterns
- Cross-references to existing files

### 4. Report

Tell the user the plan is ready and summarize:
- Number of phases
- Key files involved
- Any decisions that need user input

## After Planning

When the user asks to execute a phase, use the `/builder` subagent with the phase spec from the plan. After each phase, offer to run `/reviewer` to validate the work. Update the plan's todo status as phases complete.
