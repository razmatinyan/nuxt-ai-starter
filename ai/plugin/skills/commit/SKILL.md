---
name: commit
description: Create a git commit for the current changes with a Conventional Commits message. Only when the user explicitly asks to commit.
disable-model-invocation: true
argument-hint: "[message hint]"
---

# Commit

1. Run `git status` and `git diff` (staged and unstaged) to see what changed. Never stage `.env` files, secrets or build output.
2. If the changes mix unrelated work, propose splitting them into several commits and ask.
3. Stage the relevant files by name (not `git add -A` blindly).
4. Write the message:
   - Conventional Commits: `type(scope): summary` with type `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `build` or `ci`.
   - Summary in the imperative, at most ~72 characters, no trailing period.
   - Body only when the *why* isn't obvious.
   - Follow the co-author rule in AGENTS.md (working rule "Git") exactly.
5. Commit. The pre-commit hook formats staged files; if it fails, fix the cause and create a new commit (don't use `--no-verify`, don't amend unless asked).
6. Don't push unless the user asked for it.

Report the commit hash and message.
