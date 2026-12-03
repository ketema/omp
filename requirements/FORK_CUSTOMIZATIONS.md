# Fork Customizations — MUST SURVIVE EVERY UPSTREAM RECONCILE

`ketema/omp`, forked from `can1357/oh-my-pi`.

This file is the **preservation checklist**. Every upstream reconcile MUST verify
each row below is present in the resulting build before that build is promoted.
`docs/RECONCILIATION_MANIFEST.md` holds the per-commit group assignments; this
file holds the *survivability contract* those groups exist to protect.

> **Why this file exists**: the 2026-10-14 reconcile replayed group
> G08-IPYTHON-PROMPT as documentation only. The requirements and contract text
> landed; the two `TOOL_DESCRIPTION` lines they describe did not. Tests passed,
> docs looked complete, and the guardrail was invisible to the model at runtime
> for the life of that build. A group is not "replayed" because its docs landed.

## Verification rule

A customization is preserved only when **all four** hold:

1. **Artifact present** — the file/symbol exists in the build tree.
2. **Reachable at runtime** — it is on the surface that actually executes or
   that the model actually reads, not merely described in `requirements/`.
3. **Pinned by a test** — a test fails if it is removed.
4. **Effective in the deployed environment** — the check in
   `scripts/verify-fork-customizations.sh` passes against the *deployed binary*
   and the *real launcher wrapper*, not just the source tree. Code can be
   present, reachable and tested while something outside the fork (the launcher,
   shell config) pre-empts it.

Docs-only presence is **NOT** preservation. Row 7 is the standing counterexample
for rule 2. Row 4 is the standing counterexample for rule 4: on 2026-10-26 the
askpass code survived the reconcile and its tests passed, but the `myomp`
wrapper exported a generic askpass first, so YubiKey PIN/touch prompts had no
sound for a build's lifetime.

## Preservation checklist

| # | Group | What must survive | Verify by |
|---|---|---|---|
| 1 | G01-RLM-IPYTHON | `packages/rlm` subsystem: kernel, transports, snapshots/compression, ledger, recursion, safety, 4 ported engines, `rlm-runtime` Python package | `git ls-files packages/rlm` >= 43 files; `bun test packages/rlm` |
| 2 | G01 (tool) | The `ipython` tool itself: `TOOL_NAME = "ipython"` in `packages/rlm/src/tool.ts`, registered in `packages/rlm/src/extension.ts` | tool appears in the live device inventory; `tool_alignment.test.ts` |
| 3 | G01 (pinning) | `ipython` pinned as an essential, top-level native tool | native-tool pinning tests |
| 4 | G02-SSH-ASKPASS | `YUBI_ASKPASS_PATH`, `SSH_ASKPASS_DISPLAY_VALUE`, `NATIVE_ASKPASS_ENVIRONMENT` in `packages/coding-agent/src/exec/non-interactive-env.ts`. omp honours a usable parent `SSH_ASKPASS` first and otherwise falls back to a generic `ssh-askpass` on PATH. `YUBI_ASKPASS_PATH` is **defined but not yet used** by the resolver, so the YubiKey beep and PIN/touch cue depend on the launcher wrapper exporting `~/bin/yubi-askpass` (see "Out-of-tree files" below) | `non-interactive-env.test.ts`; `scripts/verify-fork-customizations.sh` row 4 and `--live` |
| 5 | G03-NATIVE-MODIFIERS | `packages/tui/src/native-modifiers.ts` + `native-modifiers-internal.ts`: macOS CoreGraphics modifier recovery, Shift+Enter before paste classification | `native-modifier-detection.test.ts` |
| 6 | G04-HYGIENE-DOCS | `.gitignore` entries for `kernel-state.*` and local agent runtime artifacts | `grep kernel-state .gitignore` |
| 7 | G08-IPYTHON-PROMPT | **Two lines inside `TOOL_DESCRIPTION`** (`packages/rlm/src/tool.ts`): the literal/statically-inspectable write-path rule, and the `dill.dump_session` bare-filename rule. Origin `d77c5e1f1d`. **Lost in the 2026-10-14 reconcile; restored by `dbe99396e8`.** | `bun test packages/rlm/tests/tool.spec.ts -t "F-269"` |
| 8 | G07-PINNED-SPAWN (spawn half), **unified with upstream's per-call model (ketema/omp#72)** | An agent can call a sub-agent with an explicit model string, role alias (`@smol`, `@default`), or candidate fallback array under `task.perCallModel` (`packages/coding-agent/src/task/{settings,model-approval,structured-subagent}.ts`; task items, eval `agent()` and `workpool()`). It is **off by default**, so the operator config `~/.omp/agent/config.yml` must carry `task.perCallModel: "on"` (quoted: bare `on` is YAML true); a call may name a model the operator lists in `modelRoles`, the parent's model, the agent's own, or a valid candidate array. Restored on top of upstream's gate in #72. | `bun test packages/coding-agent/test/task/model-approval.test.ts packages/coding-agent/test/task/structured-subagent.test.ts -t "POST-PCM"`; `grep -c -a perCallModelAllow <binary>` is above 0; `grep -E 'perCallModel:\s*"?on"?' ~/.omp/agent/config.yml` matches; `scripts/verify-fork-customizations.sh` row 8 |
| 9 | G11-SHELL-ENV-PARITY | `packages/coding-agent/src/utils/shell-snapshot-fn-env.sh` and session shell-env parity | `extension-session-shell-env.test.ts` |
| 10 | G16-RAW-IO-LOCK-SAFETY (PRs #51, #58, #60; issue #15586) | omp keeps its SQLite locks when its read, write, grep and shell tools touch database files, by going through a raw-IO helper. Artifacts: `packages/coding-agent/src/tools/raw-io-{client,lines,protocol,worker}.ts`, `crates/pi-vfs/src/helper.rs`, `contracts/raw_io_helper.contract.{py,ts}`. Also from #58: RLM isolation flags are admitted before CLI validation (`contracts/rlm-tool.contract.ts`). **Routing re-ported onto upstream's v18.18.7 code in the reconcile (#70):** native file opens in `crates/pi-vfs/src/{fs,file}.rs` (`native::read`, `Repr::Helper`); `crates/pi-walker/src/fs/mod.rs` (`helper_open`, `handle_path` in `fs/native/unix.rs`) and `grep/run.rs` (helper failures fail the search); `crates/pi-shell/src/vfs.rs` (`opens_in_helper`), the redirect pump in `crates/pi-shell/src/sys/pump.rs` and `crates/pi-natives/src/shell.rs` (a helper failure mid-redirect fails the run). The fork's brush-core and `pi-builtins/exec.rs` patches are gone because upstream deleted those files. Upstream's own OFD-lock fix for #15586 (PR #17833, Linux only) arrives with the tree and coexists with this. Overhead and coverage gaps are tracked in ketema/omp#71. | `bun test` the `packages/coding-agent/test/tools/` files named `raw-io-*`, `grep-walker-raw-io`, `shell-opens-raw-io` and `read-prefix-raw-io`; `grep -c -a raw-io <binary>` is above 0 (21 in the 2026-11-06 build) |
| 11 | G17-CONTEXT-WORKBENCH (PRs #61 to #64; issue #27) | Context efficiency for the model: the kernel autostarts the helper workbench (`packages/rlm/src/workbench.ts`), filed tool results are live kernel variables (`packages/rlm/src/ipython_filing.ts`), skill, `xd://` doc and memory text is never elided (`packages/coding-agent/src/tools/authority-text.ts`, used by `read.ts` and `output-meta.ts`), and the first user message carries the reminder (`packages/rlm/src/user_reminder.ts`, wired in `packages/rlm/src/extension.ts`). | `bun test packages/coding-agent/test/tools/authority-text-in-full.test.ts packages/rlm/tests/ipython_filing.spec.ts packages/rlm/tests/user_reminder.spec.ts`; `grep -c -a "Remember to be context efficient" <binary>`, `grep -c -a workbench-ready <binary>` and `grep -c -a artifact_ <binary>` are each above 0 |
| 12 | G18-TURN-TOOL-CALLS (PR #66; issue #65) | `ToolCallEvent.turnToolCalls`: name and input of every call in the assistant message, set on each call's event in `#beforeToolCall` (`packages/coding-agent/src/session/agent-session.ts`; type in `src/extensibility/extensions/types.ts`). The State Batch Guard hook in `ketema/omp-hooks` depends on it. | `bun test packages/coding-agent/test/agent-session-message-pipeline.test.ts -t "passes turnToolCalls"`; `grep -c -a turnToolCalls <binary>` is above 0. **The 2026-11-06 deployed build has 0: it predates #66.** |
| 13 | G19-FORK-GATE (PR #47) | This file and `scripts/verify-fork-customizations.sh`. | `sh scripts/verify-fork-customizations.sh` exits 0 |
| 14 | G20-CONSTITUTIONAL-OS-CI (PRs #48, #50) | `.github/workflows/auto-add-to-project.yml` (adds issues and PRs to the Constitutional OS project) and `.github/workflows/plan-schema.yml` (neutered plan-schema placeholder). | both files exist on `main` |
| 15 | G21-FORK-CI (issue #80) | The fork's own CI: `.github/workflows/fork.yml` and `.github/actions/kernel-env/action.yml`. `.github/workflows/ci.yml` stays **byte-identical to upstream** (take upstream's on every reconcile) and the `CI` and `OMP Nix` workflows are **disabled in the repository's Actions settings**, which no file records: re-disable them if the repository is recreated. At reconcile time, run upstream's suite by hand and compare its failing set with upstream's. | `git diff --quiet <upstream tag> -- .github/workflows/ci.yml`; `gh workflow list -R ketema/omp --all` shows `CI` and `OMP Nix` as `disabled_manually`; the `Fork CI` run on the PR |
| 16 | G22-MCP-CONFIG-SERVER-ORDER (issue #85) | `MCPManager` records configured server key order from `mcp.json` (`#serverOrder` in `connectServers`) and `sortMCPToolsByName(tools, serverOrder)` ranks tools by configured server order before lexicographical tool-name tie-break (preserving prompt-cache stability while keeping high-frequency servers ahead of large tail servers like `grafana-mcp`). | `bun test packages/coding-agent/test/mcp-tool-ordering.test.ts` (7 pass) |

Rows 10 to 14 were added on 2026-11-10 (issue #67). `scripts/verify-fork-customizations.sh` does **not** check them yet: it passes 12 checks that cover rows 1 to 9. Until the script is extended, "verify by" for rows 10 to 14 is run by hand. A passing script run does not prove these rows survived.

By-hand results on 2026-11-10, run against `main` at `5dd4cdf805` (bun 1.4.4): row 11, 21 tests pass; row 12, 1 test passes; row 10, 34 pass and **1 fails** (`raw-io-lines.test.ts`, "does not accumulate a 48 MiB single line with no newline", POST-RAWIO-3: parent RSS grew 25 to 27 MiB against a 24 MiB limit, 3 of 3 runs). The failure has not been investigated; it may be this machine or a real regression in the raw-IO line pager.

### Deliberately NOT carried

| Group | Disposition |
|---|---|
| G07-PINNED-SPAWN (**pinned dock half**) | **Intentionally dropped.** The pinned TUI prompt input box (`packages/tui/src/pinned-viewport.ts`, `contracts/pinned_dock.contract.ts`, `plans/pinned-dock-refactor.plan.yml`, and 6 further artifacts) is not carried forward. Do not re-replay without an explicit decision. The **spawn-model half of G07 is separate and MUST survive** — see row 8. |
| G05-UPSTREAM-SYNC-MARKERS, G06-FORK-MERGES | Historical topology/markers; superseded, dropped by disposition. |
| G13-OLD-PROMPT, G14-OLD-PINNED-TIPS, G15-ORIGIN-UPSTREAM | Superseded or already upstream. |
| `packages/coding-agent/src/utils/git.ts` | **Not ours to keep.** Upstream removed it in `2a7db5855d` (pi-vcs crate unifying Git and Jujutsu). A prior replay resurrected it by accident; `148c11294a` correctly deleted it again. Its absence is *correct*, not a regression. |
| Fork `model` passthrough (`spawn.model = item.model`), role aliases and arrays on the task `model` argument, `modelInheritsLiveThinkingLevel`, `spawn-model.test.ts`, `vibe/spawn-model-role.test.ts` | **Replaced by upstream's `task.perCallModel`** in the v18.18.7 reconcile (#70, Ketema 2026-11-10: "take upstream"). Restoring aliases, explicit-string calls beyond upstream's approved set and arrays on top of it: ketema/omp#72. See row 8. |
| `crates/vendor/brush-core` and `crates/pi-builtins/src/exec.rs` fork patches (shell-redirect VFS pumps) | **Gone with their files:** upstream replaced brush with the `pi-shell` engine. The raw-IO routing was re-ported to `crates/pi-shell` (row 10). |
| `packages/coding-agent/src/tools/fs-cache-invalidation.ts` and the `invalidateFsScanAfterWrite` calls | **Not ours to keep.** Upstream's `pi-walker` (`fcf34aaeb0`) removed the scan cache they invalidated. |
| `createContextEfficiencyExtension` (`packages/coding-agent/src/context/context-efficiency-enforcement.ts`, PRs #61 to #63) | **Present but intentionally unmounted.** `packages/coding-agent/src/sdk.ts` does not call it on `main`: PR #64 unmounted it because the extension hid skills and tools from the model (Ketema, 2026-11-05). Do not re-mount it in `createAgentSession` without an explicit decision. Row 11 is the replacement. |

## Post-reconcile audit procedure

Run before promoting any reconcile build:

```sh
BUILD=<reconcile worktree>
cd "$BUILD"

# Rows 1-3, 7: RLM subsystem + ipython tool + prompt guardrails
bun test packages/rlm

# Row 7 specifically — the regression this file was written for
bun test packages/rlm/tests/tool.spec.ts -t "F-269"

# Row 8: per-spawn model selector
bun test packages/coding-agent/test/task/model-approval.test.ts

# Rows 4, 5, 9
bun test packages/coding-agent/test/non-interactive-env.test.ts
bun test packages/tui/test/native-modifier-detection.test.ts
bun test packages/coding-agent/test/extension-session-shell-env.test.ts

# Row 6
grep -q 'kernel-state' .gitignore && echo "gitignore OK"
```

Then confirm **reachability**, which tests alone do not prove: the `ipython` tool
is present in the live device inventory, and its description text actually
contains the row-7 guardrails as delivered to the model.

### Deployed-build acceptance (rule 4)

```sh
# Fast, deterministic: build contents, binary strings, wrapper logic. No network.
scripts/verify-fork-customizations.sh --binary <deployed omp> --wrapper ~/bin/myomp

# Add the bun tests the checklist names, and one end-to-end model call that
# reads the SSH_ASKPASS a tool subprocess actually receives.
scripts/verify-fork-customizations.sh --binary <deployed omp> --tests --live
```

Exit 0 only if every check passes; a check that cannot run fails. Do not report
"customizations preserved" without this output for the build being promoted.
When a row changes, update its check in the script in the same change.

## Registry maintenance (added 2026-11-10, issue #67)

A customization is part of the fork only when it has a row in the checklist above.

1. **Same PR.** A PR that adds or changes fork behavior (anything lost by taking upstream's version of a file) MUST add or update its row in that PR: the artifacts, the runtime surface, a test that fails if it is removed, and a marker in the built binary.
2. **Explicit none.** A PR that adds no row writes `Registry: none, <reason>` in its description.
3. **Before any build that will be deployed.** List the PRs merged to `main` since the last reconcile (`gh pr list -R ketema/omp --state merged`) and compare them with the PR numbers named in this file. Every fork PR must be named here or be marked as not a customization. Add the missing row through a PR first.
4. **Row and check move together.** When a row is added or changed, its check in `scripts/verify-fork-customizations.sh` changes in the same PR.
5. **Reconcile.** The fork's `upstream` branch on `origin` mirrors `can1357/oh-my-pi`. Refresh it to the target stable release before a reconcile, then merge it; the `omp-fork-build-deploy` and `fork-reconcile` skills hold the procedure.

**Enforcement status (2026-11-10).** Rules 1 to 3 are reminders only: the project rule `.omp/RULES.md` and the `omp-fork-build-deploy` skill. No gate stops a merge or a deploy that breaks them. Rule 4 is not met for rows 10 to 14 yet. A follow-up must add the gates.

## Out-of-tree files that interact with the fork

These live outside this repository (in `ketema/HomeDirectory` and the home
directory) but change what the fork's behaviour amounts to at runtime. A
reconcile or deploy must confirm each still does its part.

| File | Must do | Checked by |
|---|---|---|
| `~/bin/myomp` | Export `SSH_ASKPASS=$HOME/bin/yubi-askpass` before launching omp (first branch; warn on stderr if falling back) | script row 4, `--live` |
| `~/bin/yubi-askpass` | Be executable; beep and notify on touch, beep and raise the PIN and host-key dialogs | script row 4 |
| `~/.omp/agent/config.yml` | Model roles and fallback chains point at providers that still exist | manual review after provider changes |
| `~/.ssh/config` + `~/bin/forwarded-agent-heal` + `~/bin/presence-check` | GitHub auth picks the YubiKey at the desk or the forwarded agent on the phone without hanging | `ssh -G github.com`, `presence-check --explain` |

## Follow-ups (not done)

- Make the resolver use `YUBI_ASKPASS_PATH` as a real fallback so omp does not
  depend on the wrapper for the cue. This is a source change with its own tests.

## Known environment coupling (not code, do not "fix")

- `~/.omp/agent/config.yml` `disabledProviders` intentionally excludes `claude`,
  `codex`, `cursor`, `gemini`, and others. The Python hook suite under
  `~/.claude/hooks/` is run by the Claude Code harness, not by OMP. This
  separation is deliberate.
- The `dist/omp` binary is signed with a Developer ID but **not notarized**.
  That is correct: it is local-only and moves between machines over git/SSH,
  which never sets `com.apple.quarantine`.
