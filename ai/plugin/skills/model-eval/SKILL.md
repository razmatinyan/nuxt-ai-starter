---
name: model-eval
description: Run the team's small eval set in docs/ai-evals/ to compare AI models, effort levels or changed agent instructions. Only when the user explicitly asks to run the evals.
disable-model-invocation: true
argument-hint: "[task id]"
---

# Run the AI evals

The eval set in `docs/ai-evals/` is a few real tasks from this repo, each with a rubric. It answers "is this model / effort level / AGENTS.md change better for *our* work?" (see `docs/ai-evals/README.md`).

For each task (or only the one given as an argument):

1. Create a throwaway branch or worktree from the commit named in the task, so the main work is untouched. Ask first if that isn't possible.
2. Do the task exactly as written, without extra help beyond what the task file gives.
3. Grade yourself against the rubric honestly. Mark anything you couldn't check as "unchecked", not "pass".
4. Record in `docs/ai-evals/results.md`: date, tool, model, effort level, task, rubric score, time taken, roughly how many turns, and what a human would still need to fix.
5. Delete the throwaway branch/worktree unless the user wants to inspect it.

Single runs are noisy. If the user is choosing between options, suggest running each task more than once.
