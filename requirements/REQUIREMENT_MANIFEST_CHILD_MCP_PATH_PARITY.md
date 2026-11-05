# REQ-2026-CMPP: Universal Agent MCP Tool Access and Parent PATH Parity

## CCABDD Governance

Human owns: intent (front) + reality judgment (back).
AI owns: enforcement (middle).
Neither crosses the boundary.

Human confirms whether real-world effect matches intent.
AI never infers success from metrics.

Rule 3: No discretion. No judgment. Only state.
No contract executes unless all predicates evaluate to TRUE.

## Actors

| Actor | Identifier |
|:------|:-----------|
| Ketema | `ketema` |
| oMACarchy | `omacarchy` |
| Aegis | `aegis` |
| omp | `omp` |
| AcpAgent | `acp_agent` |
| SubagentExecutor | `subagent_executor` |
| RlmBootstrap | `rlm_bootstrap` |

## 1. Intent Traceability

- **Source Prose**:
  > "we must fix those bottle necks. it is my command that all agents, sub or virtual or otherwise have access to mcp tools. rtk must be on sub agents path. subagents must have the same path as their parent agent. bottleneck 1 is unclear as to what happened. please explain further. did the sub agent simply not alert when it was done?"
  >
  > "Yes, but the Claude session has been closed. you will need to create a new peer on the macbookpro. you can use any model that has a 1M context window. you can name it whatever you want. have it regin context on the previoius work you did with the previous claude peer. control and instruct it to act as your adversarial peer to close gaps."
  >
  > Key adjudicating answers (2026-11-04):
  > - `d1_agent_mcp_scope`: "Grant it to every session type that can be created. ALL agents in omp can use mcp tools"
  > - `d2_acp_mcp_scope`: "Bind ACP client mcpManager into ACP subagents + revive (Recommended)"
  > - `d4_rtk_missing_behavior`: "Warn loudly and continue"
  > - `approve_cmpp_plan`: "Approve SLICE-1 through SLICE-4 plan (Recommended)"
  > - `d3_parent_path_source`: "Parent process.env.PATH at spawn (Recommended)"
  > - `b6_no_read_xdev_transport`: "Mount under xd:// with read + deviceOnlyWrite (Recommended)"
  > - `b9_fm23_security_audit`: "Accept with oMACarchy + Aegis peer audit"
- **Our Understanding**: Every session type that `omp` creates (`task` subagents, `eval` `agent()` virtual agents, `vibe` child agents, `rlm` recursive children, ACP-spawned subagents, revived subagents, `/tan` fork sessions, `cleanse` sessions, `plan-mode` subagents, `restrictToolNames` sessions, `seance` sessions, `commit/agentic` sessions, `compress` sessions, `security/coordinator` sessions, and `agents-hub` `generateAgent` sessions) must receive MCP tool access from its owning session's `MCPManager` (or `MCPManager.instance()` for non-ACP utility sessions when no owning session `mcpManager` is supplied), mounting MCP tools under `xd://mcp__*` with `read` and `deviceOnlyWrite = true` when `xdev` is enabled and `toolNames` omitted `read` or `write`. `AcpAgent.#configureMcpServers` binds `record.mcpManager` onto `record.session`'s `ToolSession` per-session (never writing `MCPManager.setInstance`, preventing cross-session leaks across concurrent ACP sessions). Each child environment builder (`procmgr` bash spawn env, MCP stdio transport env, and `RlmBootstrap` Python kernel env) preserves the parent process's `process.env.PATH` at spawn; `RlmBootstrap` throws when `process.env.PATH` is unset or empty; and `SubagentExecutor` performs an uncached `PATH` probe for `rtk` (deduplicated once per parent session) that emits a loud warning naming `rtk` and `PATH` when `rtk` is absent.
- **Ambiguity Score**: 0

## 2. The Actor Matrix

| Actor | Permission Level | Prohibited Actions |
|:------|:-----------------|:-------------------|
| Ketema | Approves requirements, plan, and final acceptance | — |
| oMACarchy | Integration owner: authors contracts, tests, and implementation in worktree `feat/universal-agent-mcp-and-path-parity`; builds and deploys on Linux | Merging without Aegis's adversarial audit |
| Aegis | Adversarial auditor: audits manifest, plan, contracts, RED failure proof, and GREEN implementation on the Mac | Rubber-stamping unverified claims |
| omp | Creates and runs Parent Sessions and Child Sessions | Stripping MCP tools from a Child Session when an `MCPManager` exists; mutating `MCPManager.setInstance` from an ACP session |
| AcpAgent | Connects client-supplied MCP servers in `omp acp` | Leaving `record.session`'s `ToolSession` without `record.mcpManager` or leaking `record.mcpManager` into `MCPManager.setInstance` |
| SubagentExecutor | Spawns and revives Child Sessions | Dropping `mcpManager` or `enableMCP` on restricted, plan-mode, revived, `/tan`, `cleanse`, `seance`, `commit`, `compress`, `security`, or `generateAgent` sessions |
| RlmBootstrap | Starts the Python RLM kernel | Falling back to a hardcoded `PATH` when `process.env.PATH` is unset or empty |

## 3. The State Transition

- **Initial State (S0)**: At `35e9139e852f698ac7ceb8027d2b689918e828da`, `AcpAgent#configureMcpServers` stores `record.mcpManager` without binding it onto `record.session`'s `ToolSession`, so ACP subagents get zero MCP tools and revived ACP subagents fall back to `MCPManager.instance()`; `persisted-revive.ts` and `tan-command-controller.ts` pass `enableMCP: false` alongside `mcpTools`, breaking transitive grandchild MCP inheritance, `## MCP Server Instructions`, and non-mounted active tool retention (`M10`); `structured-subagent.ts`, `executor.ts`, `sdk.ts`, `seance-policy.ts`, `cleanse/agent.ts`, `commit/agentic/agent.ts`, `compress/session.ts`, `security/coordinator.ts`, and `agents-hub-deps.ts` disable MCP on restricted or utility sessions; `packages/rlm/src/bootstrap.ts:275` silently falls back to a hardcoded `PATH`; and no uncached check warns when `rtk` is missing from a subagent's `PATH`.
- **Transformation**: Implement `SLICE-1` through `SLICE-4` in `plans/universal-agent-mcp-and-path-parity.plan.yml` in worktree `/home/ketema/projects/omp.feat-universal-agent-mcp-and-path-parity` under `CONTRACTS -> RED -> GREEN`, pass Aegis's adversarial audit, merge to `ketema/omp` `main`, and deploy to both hosts.
- **Terminal State (S1)**: omp grants every session type `mcpManager` and MCP tool access (`xd://mcp__*` under `xdev` with `read` + `deviceOnlyWrite = true` when `toolNames` omitted `read` or `write`, or top-level MCP proxy tools when `xdev` is off); `AcpAgent` binds `record.mcpManager` per-session onto `record.session` without touching `MCPManager.setInstance`; `persisted-revive` reads `ctx.session.mcpManager ?? MCPManager.instance()`; each child environment builder preserves the parent's `process.env.PATH` at spawn; `RlmBootstrap` throws on missing `PATH`; and `SubagentExecutor` emits a deduplicated loud warning naming `rtk` and `PATH` whenever an uncached `PATH` scan does not find `rtk`.

## 3.5 Integration Specification

### Dependency Graph

- `AcpAgent.#configureMcpServers` (`packages/coding-agent/src/modes/acp/acp-agent.ts:3057`) DEPENDS ON `AgentSession.setMcpManager` (`packages/coding-agent/src/session/agent-session.ts`) to bind `record.mcpManager` onto `record.session`'s `ToolSession` (`toolSession.mcpManager` and `toolSession.enableMCP`) per-session without mutating `MCPManager.setInstance`.
- `persisted-revive.ts` (`:222, :289, :303`), `tan-command-controller.ts` (`:176`), and `cleanse/agent.ts` (`:112`) DEPEND ON `ctx.session.mcpManager ?? MCPManager.instance()` and `createAgentSession` (`packages/coding-agent/src/sdk.ts:2628`) to preserve `toolSession.mcpManager`, `toolSession.enableMCP = true`, `## MCP Server Instructions`, and active MCP proxy names across revival and grandchild spawns.
- `buildExecutorOptions` (`packages/coding-agent/src/task/structured-subagent.ts:703`), `runSubprocess` (`packages/coding-agent/src/task/executor.ts:4636`), `seance-policy.ts` (`:6`), `commit/agentic/agent.ts` (`:72`), `compress/session.ts` (`:64`), `security/coordinator.ts` (`:266`), and `agents-hub-deps.ts` (`:160`) DEPEND ON `createAgentSession` (`packages/coding-agent/src/sdk.ts:2628, :3605, :3810`) and `createTools` (`packages/coding-agent/src/tools/index.ts:887`) to register `read` + `deviceOnlyWrite = true` `write` under `xdev` when MCP tools exist on a session whose `toolNames` omitted `read` or `write`.
- `SubagentExecutor` (`packages/coding-agent/src/task/executor.ts`), `procmgr` (`packages/utils/src/procmgr.ts`), `MCPStdioTransport` (`packages/coding-agent/src/mcp/transports/stdio.ts:588`), and `RlmBootstrap` (`packages/rlm/src/bootstrap.ts:275`) DEPEND ON `process.env.PATH` at spawn and uncached `rtk` resolution.

### Control Flow Requirements (Sequencing Specs)

| ID | Caller | Must Invoke | Temporal Constraint | Breaks If Missing |
|----|--------|-------------|---------------------|-------------------|
| SEQ-CMPP-1 | `AcpAgent.#configureMcpServers` | `record.session.setMcpManager(manager)` | BEFORE `enqueueMcpToolsRefresh()` completes | ACP subagents see `session.enableMCP === false` and `session.mcpManager === undefined` |
| SEQ-CMPP-2 | `persisted-revive`, `tan-command-controller`, and `cleanse` | `createAgentSession` / `ToolSession` with `enableMCP: true` and `ctx.session.mcpManager ?? MCPManager.instance()` | DURING child session construction | Child or grandchild sessions lose MCP tools, `## MCP Server Instructions`, or active proxy tools (`M10`) |
| SEQ-CMPP-3 | `createTools` (`tools/index.ts`) and `createAgentSession` (`sdk.ts`) | register `read` and `deviceOnlyWrite = true` `write` transport and allocate `toolSession.xdev` for restricted or utility sessions under `xdev` when MCP tools exist | BEFORE partitioning `initialToolNames` into `toolSession.xdev.mountedNames` | Utility sessions without `read` (`commit`, `compress`, `generateAgent`) dump 131 full MCP schemas top-level or drop `options.mcpTools` |
| SEQ-CMPP-4 | `runSubprocess` (`task/executor.ts`) | verify child spawn `PATH` parity against `process.env.PATH` and run an uncached `rtk` `PATH` probe | BEFORE driving the subagent session | Missing `rtk` or child `PATH` drift goes unnoticed |

### Integration Points Checklist

| ID | Source | Target | Handoff Data | Contract Clause |
|----|--------|--------|--------------|-----------------|
| IP-CMPP-1 | `AcpAgent.#configureMcpServers` | `AgentSession.setMcpManager` | `MCPManager \| undefined` (per-session only) | `POST-CMPP-1`, `SEQ-CMPP-1`, `FORBIDDEN-CMPP-3` |
| IP-CMPP-2 | `persisted-revive` / `tan-command-controller` / `cleanse` | `createAgentSession` / `ToolSession` | `{ enableMCP: true, mcpManager, mcpTools }` | `POST-CMPP-2`, `SEQ-CMPP-2` |
| IP-CMPP-3 | `structured-subagent` / `executor` / `seance` / `commit` / `compress` / `security` / `agents-hub` | `createAgentSession` (`sdk.ts`) & `createTools` (`tools/index.ts`) | `{ restrictToolNames: true, enableMCP: true, mcpManager, mcpTools }` | `POST-CMPP-3`, `SEQ-CMPP-3` |
| IP-CMPP-4 | `procmgr` / `stdio.ts` / `RlmBootstrap` / `SubagentExecutor` | Child spawn env & uncached `rtk` probe | `process.env.PATH` → child `PATH` + deduplicated `rtk` warning on miss | `POST-CMPP-4`, `POST-CMPP-5`, `ERRORS-CMPP-1` |

### Lifecycle Paths

| Component | INIT (created/started by) | CLEANUP (stopped/released by) |
|-----------|---------------------------|-------------------------------|
| `record.mcpManager` in `AcpAgent` | Created in `#configureMcpServers`, bound per-session via `record.session.setMcpManager(manager)` | Cleared via `record.session.setMcpManager(undefined)` and `disconnectAll()` on reconfigure or `#disposeSessionRecord` |
| Child `MCPToolFollower` | Subscribed via `followMCPTools(mcpManager)` before `createAgentSession` | Unsubscribed via `session.addDisposer(unsubscribe)` on child session dispose |

## 4. Hard Invariants (The "Never" List)

| ID | Category | Invariant | Verification | Priority | Rationale |
|----|----------|-----------|--------------|----------|-----------|
| INV-CMPP-01 | Universal MCP | omp SHALL NOT strip `mcpManager` or `mcpTools` from any Child Session (`task`, `eval` `agent()`, `vibe`, ACP subagent, `persisted-revive`, `/tan`, `cleanse`, `plan-mode`, `restrictToolNames`, `seance`, `commit`, `compress`, `security`, `generateAgent`) when an owning session `mcpManager` or `MCPManager.instance()` exists. | Test | High | Ketema decision D1: all session types in omp can use MCP tools. |
| INV-CMPP-02a | ACP discovery isolation | `createAcpSessionFactory` SHALL NOT run on-disk `.mcp.json` discovery at initial ACP session creation. | Test | High | Ketema decision D2: preserve issue #1234. |
| INV-CMPP-02b | ACP per-session isolation | `AgentSession.setMcpManager` SHALL NOT mutate the process-global `MCPManager.setInstance`. | Test | High | Aegis B2: prevent cross-session MCP leaks across concurrent ACP sessions. |
| INV-CMPP-03 | Device-only write safety | omp SHALL NOT grant unrestricted host filesystem writes to a read-only or restricted Child Session when registering `write` as the `xd://` device transport (`deviceOnlyWrite` MUST be `true` when `toolNames` omitted `write`; Ketema accepted external MCP tool side effects on `xd://mcp__*` under D1/B9). | Test | High | Ketema decisions D1, B6, B9. |
| INV-CMPP-04 | No silent PATH fallback | RlmBootstrap SHALL NOT substitute a hardcoded fallback `PATH` when `process.env.PATH` is unset or empty. | Test | High | CL9-A / GOV-06: fail loudly on missing required environment. |
| REQ-CMPP-01 | Transitive MCP | omp SHALL preserve `toolSession.mcpManager`, `toolSession.enableMCP === true`, `## MCP Server Instructions`, and active MCP proxy tools (`M10`) on revived subagents, `/tan` forks, and `cleanse` sessions using `ctx.session.mcpManager ?? MCPManager.instance()` so their own child subagents also inherit MCP tools. | Test | High | Closes gaps M3, M4, M8, M10. |
| REQ-CMPP-02 | ACP subagent MCP | AcpAgent SHALL bind `record.mcpManager` per-session onto `record.session` via `setMcpManager` so every subagent and revived subagent spawned from an ACP session receives that ACP session's connected MCP tools without leaking to other ACP sessions. | Test | High | Closes gaps M5, M6, B2. |
| REQ-CMPP-03 | Restricted & utility MCP | omp SHALL provide MCP tool access to `plan-mode`, `restrictToolNames`, `eval` `agent()` virtual, `seance`, `commit`, `compress`, `security`, and `generateAgent` sessions whenever an `MCPManager` exists, registering `read` and `deviceOnlyWrite = true` `write` under `xdev` when `toolNames` omitted `read` or `write`. | Test | High | Closes gaps M1, M2, M9, B3, B6 per D1 and B6. |
| REQ-CMPP-04 | Parent PATH parity | Each child environment builder (`procmgr` bash spawn env, MCP stdio transport env, and `RlmBootstrap` kernel env) SHALL preserve the Parent Session's `process.env.PATH` at spawn. | Test | High | Closes gaps P1, P2, P5, B5, N6 per D3. |
| REQ-CMPP-05 | rtk PATH warning | When an uncached scan of a subagent's inherited `PATH` does not find an executable `rtk`, SubagentExecutor SHALL emit a loud warning (deduplicated once per parent session) naming `rtk` and the inspected `PATH` and allow the subagent to continue. | Test | High | Closes gap P6, N5 per D4. |
| REQ-CMPP-06 | RLM PATH fail-closed | When `process.env.PATH` is unset or empty during `RlmBootstrap`, RlmBootstrap SHALL throw an error naming `PATH` instead of falling back to a hardcoded path string. | Test | High | Closes gap P3 (CL9-A). |

## 5. High-Entropy Zones (Adjudicated)

| Zone | Question | Resolution | Decided By |
|------|----------|------------|------------|
| D1 | Which session types receive MCP tools? | omp grants MCP tool access to every session type (`task`, `eval` `agent()`, `vibe`, ACP subagents, `plan-mode`, `restrictToolNames`, `persisted-revive`, `/tan`, `cleanse`, `seance`, `commit`, `compress`, `security`, `generateAgent`) whenever an `MCPManager` exists. | User (CL4) |
| D2 | How do ACP sessions and their subagents resolve MCP servers? | `createAcpSessionFactory` keeps `enableMCP: false` (#1234; non-Matrix top-level ACP `M7` remains client-owned) and `AcpAgent` binds `record.mcpManager` per-session onto `record.session` via `setMcpManager` so ACP subagents and revived ACP subagents inherit the ACP client's MCP servers. | User (CL4) |
| D3 | What is the authoritative parent `PATH` that child sessions match? | The Parent Session's `process.env.PATH` at spawn across `procmgr`, MCP stdio, and `RlmBootstrap` (`P5` live persistent-shell mutations are out of scope). | User (CL4) |
| D4 | What happens when `rtk` is missing from a subagent's `PATH`? | SubagentExecutor emits a loud warning (deduplicated per parent session) naming `rtk` and `PATH`, and continues. | User (CL4) |
| B6 | How do utility sessions that omit `read` (`commit`, `compress`, `generateAgent`) access MCP tools when `xdev` is enabled? | `createTools` registers `read` + `deviceOnlyWrite = true` `write` so MCP tools mount under `xd://mcp__*` without dumping full schemas top-level. | User (CL4) |
| B9 | Does granting MCP tools to `seance`, `compress`, and `plan-mode` require a separate 4-family `FM-2.3` panel? | Ketema accepted the external MCP side-effect boundary under oMACarchy + Aegis peer audit. | User (CL4) |

## 5.5 Rejected Alternatives

| Decision | Alternative Considered | Why Rejected |
|----------|------------------------|--------------|
| Grant MCP to all session types (D1) | Exclude `seance`, `commit`, `compress`, `security`, or `plan-mode` | Ketema explicitly commanded that ALL agents in omp have access to MCP tools |
| Per-session `setMcpManager` without `MCPManager.setInstance` (B2) | Call `MCPManager.setInstance(manager)` inside `setMcpManager` | Calling `setInstance` in multi-session ACP leaks one ACP session's MCP servers into another session's children |
| Mount under `xd://` with `read` + `deviceOnlyWrite` for no-read utility sessions (B6) | Expose 131 full MCP schemas top-level on `commit`/`compress`/`generateAgent` | Dumping all MCP schemas top-level overflows narrow model context windows |
| Warn loudly and continue when `rtk` is absent (D4) | Fail subagent spawn when `rtk` is absent | Ketema adjudicated D4 = "Warn loudly and continue" |

## 6. Tool/API Interface Summary

| Interface | Purpose | Mutates State? | Called By | Triggered When |
|-----------|---------|----------------|-----------|----------------|
| `AgentSession.setMcpManager(manager)` | Binds/clears an external `MCPManager` on `this.#evalToolSession` (`mcpManager` and `enableMCP`) without mutating `MCPManager.setInstance` | YES | `AcpAgent.#configureMcpServers`, `AcpAgent.#disposeSessionRecord` | ACP session connects, reconfigures, or disposes MCP servers |
| `probeExecutableOnPathUncached(binaryName, pathEnv)` | Scans `pathEnv` entries without `$which` cache to resolve an executable (`rtk`) | NO | `runSubprocess` (`task/executor.ts`) | Subagent spawn `PATH` + `rtk` verification |

## 6.5 Blocking Dependencies

| Unresolved Zone | Blocks |
|-----------------|--------|
| none | nothing |

## 7. Failure Mode Specification

| Requirement | Failure Condition | Behavior | Notification |
|:------------|:------------------|:---------|:-------------|
| REQ-CMPP-06 | `process.env.PATH` is unset or empty when `RlmBootstrap` builds the kernel environment | RlmBootstrap SHALL throw an Error and refuse to spawn the kernel. | RlmBootstrap SHALL name `PATH` in the thrown error message. |
| REQ-CMPP-05 | `rtk` is not resolvable on the subagent's inherited `PATH` | SubagentExecutor SHALL log a warning once per parent session and continue subagent execution (CL9-D). | SubagentExecutor SHALL emit a warning naming `rtk` and the inspected `PATH`. |
| REQ-CMPP-04 | Child environment builder produces a `PATH` differing from `process.env.PATH` | The contract validator SHALL raise `ChildCapabilityParityContractError` (`POST-CMPP-4`) in tests. | The error message SHALL name the parent `PATH` and child `PATH`. |

## 8. Completion Promise (Ralph Loop Exit)

> Every session type in `omp` (`task` subagent, `eval` `agent()` virtual agent, ACP subagent, revived subagent, `/tan` fork, `cleanse`, `plan-mode`, `restrictToolNames`, `seance`, `commit`, `compress`, `security`, `generateAgent`) receives MCP tools (`xd://mcp__*` mounted devices or top-level MCP proxies) and `## MCP Server Instructions` whenever an `MCPManager` exists; `AgentSession.setMcpManager` binds `record.mcpManager` per-session without touching `MCPManager.setInstance`; a grandchild spawned by a revived or ACP subagent also receives MCP tools; utility and restricted sessions with `xd://mcp__*` retain `deviceOnlyWrite === true` so host file writes remain blocked; `RlmBootstrap` throws when `PATH` is unset/empty; `procmgr`, MCP stdio, and `RlmBootstrap` preserve `process.env.PATH`; missing `rtk` emits a deduplicated loud warning naming `rtk` and `PATH`; and all unit, integration, and live Matrix ACP subagent checks pass on both Linux and macOS.

## 9. Contract Authority

**Authoritative Source**: `contracts/child_capability_parity.contract.ts`

requirements/REQUIREMENT_MANIFEST_CHILD_MCP_PATH_PARITY.md
        ↓
plans/universal-agent-mcp-and-path-parity.plan.yml
        ↓
contracts/child_capability_parity.contract.ts
        ↓
packages/coding-agent/test/task/child-capability-parity.test.ts
        ↓
packages/coding-agent/src/* & packages/rlm/src/bootstrap.ts

## 10. Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-11-04 | Ketema Harris | Initial manifest with D1, D2, D3, D4, B6, B9 adjudicated by Ketema and Aegis Round 3 findings B1-B9 and N1-N6 resolved |
