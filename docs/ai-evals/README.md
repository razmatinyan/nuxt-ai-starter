# AI evals

A handful of **real tasks from this repo** with a rubric each. Run them when:

- a new model comes out, before switching the team default;
- you want to pick an effort level for a kind of work;
- you changed `AGENTS.md` or a skill and want to know if it helped.

Public benchmarks don't tell you how a model does on *your* code. Five good tasks do.

## How to build the set

1. Take 3–5 tasks the team actually did recently: a feature, a bug fix, a refactor, a UI change from a screenshot, a migration. Mix easy and hard.
2. For each, copy `tasks/000-template.md`, note the commit to start from, the prompt exactly as you'd give it, and a rubric written by someone who knows what "good" looks like.
3. Grade more than pass/fail: correctness, rule-following (AGENTS.md), time, cost/turns, and **how much a person had to fix afterwards**.
4. Run each task more than once when comparing options: one run shows what a model *can* do, repeated runs show what it *will* do.
5. Retire tasks every option passes, add harder ones.

## How to run

In Claude Code: `/model-eval` (or `/model-eval 001`). Otherwise give the agent the task file and the rubric yourself. Results go in `results.md`.

## Effort levels

Re-test effort levels with every new model; they don't map across models. A newer model at lower effort often matches an older one at higher effort for less time and cost. Find the lowest effort that consistently meets your rubric for each kind of task, and make that the default.
