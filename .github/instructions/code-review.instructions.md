---
applyTo: "**"
excludeAgent: "cloud-agent"
---
# Code Review Focus & Scope

Before commenting, read the PR's cited requirement manifest (`requirements/*.md`), behavioral contracts (`contracts/*` or `.ccabdd/contracts/*`), and any `plans/*.amendments.md` using repository context tools.

Review this pull request against three questions ONLY:

1. **Requirements & Contracts Met?** Flag any unmet requirement, violated contract clause/invariant, missing or broken test collection, or contract-implementation mismatch (regardless of severity).
2. **Real Security Holes?** Flag concrete vulnerabilities: credential/secret leaks, auth/permission bypasses, injection, unsafe deserialization, path traversal, or unintended privilege escalation.
3. **Common, Realistic Subversion or Data-Loss Paths?** Flag bugs that break or bypass intent through normal usage, agent/LLM inputs, or ordinary concurrency (e.g., deadlocks, silent outages, stale overwrites on normal retries).

## Explicitly Out of Scope (Do NOT Comment)

- **Trusted-Actor Self-Sabotage:** Exclude scenarios that require an authorized operator to deliberately disable a documented safeguard or corrupt trusted local state (e.g., corrupted `.git/objects`, tampered local config). **Never exclude** valid inputs, ordinary operator mistakes, or agent/LLM/PR-author/external inputs — anything a hook, guard, gate, or validator exists to constrain is always in scope, however it is spelled or quoted.
- **Contrived Micro-Edge-Cases:** Do not flag theoretical inputs with negligible real-world probability (e.g., tracked source files consisting exclusively of Unicode non-breaking spaces `U+00A0`).
- **Already-Adjudicated Tradeoffs:** Do not re-litigate design choices explicitly recorded in `requirements/` or `plans/*.amendments.md`, unless this PR changes the code that record relies on or a concrete input breaks its assumption.
- **Style & Nitpicks:** Do not comment on formatting, naming, docstrings, or style preferences enforced by linters (Ruff, Biome, Clippy).

## Follow-Up Reviews (Re-Reviews After New Pushes)

When reviewing new commits pushed to a PR that already has prior review comments:

1. **Stay locked on the prior findings list:** Verify whether previously raised findings are closed. Re-flag a prior finding ONLY if it remains unclosed.
2. **New findings must be causally tied to the fix commits:** Only raise a new comment if the new commits **introduced a regression** or broke a **directly related invariant, caller, or test** in the changed code path.
3. **No fresh speculative sweeps:** Do NOT hunt for new hypothetical edge cases in unchanged code or invent a fresh list of "what else could possibly go wrong." If all prior findings are closed and the fix commits introduced no regressions or contract violations, leave **zero** new inline comments.

## Output Discipline

- Report High/Critical findings within items 1–3, plus any violation of a cited requirement or contract clause regardless of severity.
- Order findings by impact; post at most **5 inline comments**, and note in the review summary if additional in-scope findings exist.
- If no in-scope findings exist, leave zero inline comments.
