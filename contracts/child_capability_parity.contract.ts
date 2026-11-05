// Copyright (c) 2024-2026 Ketema Harris. All rights reserved.
// SPDX-License-Identifier: LicenseRef-CCABDD-Proprietary

/**
 * CL11 Domain Contract: Universal Agent MCP Tool Access and Parent PATH Parity.
 *
 * Authority: requirements/REQUIREMENT_MANIFEST_CHILD_MCP_PATH_PARITY.md
 * Plan: plans/universal-agent-mcp-and-path-parity.plan.yml
 */

export type VerificationMethod = "test" | "execution" | "tool";

export interface Clause {
	readonly verification: VerificationMethod;
	readonly text: string;
}

// ============================================================================
// 1. Constants
// ============================================================================

export const RTK_BINARY_NAME = "rtk" as const;
export const PATH_ENV_KEY = "PATH" as const;
export const XDEV_MCP_PREFIX = "mcp__" as const;

export const SESSION_KINDS_REQUIRING_MCP = Object.freeze([
	"task_subagent",
	"eval_virtual_agent",
	"vibe_agent",
	"acp_subagent",
	"persisted_revive",
	"tan_fork",
	"cleanse",
	"plan_mode",
	"restricted",
	"seance",
	"commit_agentic",
	"compress",
	"security_coordinator",
	"generate_agent",
] as const);

export type SessionKindRequiringMcp = (typeof SESSION_KINDS_REQUIRING_MCP)[number];

// ============================================================================
// 2. Domain Exception Hierarchy
// ============================================================================

export class ChildCapabilityParityContractError extends Error {
	readonly clauseId: string;

	constructor(clauseId: string, message: string) {
		super(`${clauseId}: ${message}`);
		this.name = "ChildCapabilityParityContractError";
		this.clauseId = clauseId;
	}
}

export class MissingParentPathError extends ChildCapabilityParityContractError {
	constructor(detail = "process.env.PATH is unset or empty") {
		super("ERRORS-CMPP-1", detail);
		this.name = "MissingParentPathError";
	}
}

export class ChildMcpWithheldError extends ChildCapabilityParityContractError {
	constructor(clauseId: string, sessionKind: string) {
		super(clauseId, `MCP access was withheld from session kind '${sessionKind}' while an MCPManager was available`);
		this.name = "ChildMcpWithheldError";
	}
}

// ============================================================================
// 3. Immutable Typed Records
// ============================================================================

export interface ChildMcpGrantRecord {
	readonly sessionKind: string;
	readonly hasMcpManager: boolean;
	readonly enableMcp: boolean;
	readonly mcpToolCount: number;
	readonly hasServerInstructions: boolean;
	readonly deviceOnlyWrite: boolean;
}

export interface ChildPathParityRecord {
	readonly parentPath: string;
	readonly childPath: string;
	readonly rtkResolvedPath: string | null;
	readonly warningEmitted: boolean;
}

// ============================================================================
// 4. Pure Callable Validators
// ============================================================================

export function validateNonEmptyPathEnv(pathValue: string | undefined | null): string {
	if (typeof pathValue !== "string" || pathValue.trim().length === 0) {
		throw new MissingParentPathError("process.env.PATH must be a non-empty string");
	}
	return pathValue;
}

export function validateChildMcpGrant(record: ChildMcpGrantRecord): Readonly<ChildMcpGrantRecord> {
	if (!record.hasMcpManager || !record.enableMcp || record.mcpToolCount <= 0) {
		throw new ChildMcpWithheldError("INV-CMPP-1", record.sessionKind);
	}
	return Object.freeze({ ...record });
}

export function validateChildPathParity(record: ChildPathParityRecord): Readonly<ChildPathParityRecord> {
	validateNonEmptyPathEnv(record.parentPath);
	validateNonEmptyPathEnv(record.childPath);
	if (record.childPath !== record.parentPath) {
		throw new ChildCapabilityParityContractError(
			"POST-CMPP-4",
			`child PATH (${JSON.stringify(record.childPath)}) does not match parent PATH (${JSON.stringify(record.parentPath)})`,
		);
	}
	if (record.rtkResolvedPath === null && !record.warningEmitted) {
		throw new ChildCapabilityParityContractError(
			"POST-CMPP-5",
			"missing rtk on child PATH must emit a loud warning naming 'rtk' and PATH",
		);
	}
	return Object.freeze({ ...record });
}

// ============================================================================
// 5. Method-Aware Contract Clauses
// ============================================================================

export const CONTRACT_CHILD_CAPABILITY_PARITY = Object.freeze({
	"PRE-CMPP-1": {
		verification: "test",
		text: "When RlmBootstrap or SubagentExecutor constructs a child execution environment, the parent's PATH environment variable SHALL be a non-empty string. Source: REQ-CMPP-04, REQ-CMPP-06, INV-CMPP-04.",
	},
	"POST-CMPP-1": {
		verification: "test",
		text: "When AcpAgent.#configureMcpServers connects client-supplied MCP servers into record.mcpManager, it SHALL invoke record.session.setMcpManager(manager) so the ACP session's ToolSession exposes toolSession.mcpManager === manager and toolSession.enableMCP === true without mutating MCPManager.setInstance, and every subagent or revived subagent spawned from that ACP session inherits manager's MCP proxy tools and server instructions while createAcpSessionFactory retains enableMCP: false at initial session creation. Source: REQ-CMPP-02, INV-CMPP-01, INV-CMPP-02a, INV-CMPP-02b, SEQ-CMPP-1, IP-CMPP-1.",
	},
	"POST-CMPP-2": {
		verification: "test",
		text: "When omp revives a persisted subagent (persisted-revive.ts), forks a /tan session (tan-command-controller.ts), or constructs a cleanse session (cleanse/agent.ts) while an owning session mcpManager or MCPManager.instance() is present, it SHALL pass enableMCP: true and mcpManager to createAgentSession / ToolSession so the session retains toolSession.mcpManager, toolSession.enableMCP === true, active MCP proxy tools (when xdev is disabled), and MCP server instructions in its system prompt, and any grandchild subagent spawned from it inherits the MCP proxy tools. Source: REQ-CMPP-01, INV-CMPP-01, SEQ-CMPP-2, IP-CMPP-2.",
	},
	"POST-CMPP-3": {
		verification: "test",
		text: "When omp creates any restricted, plan-mode, eval agent() virtual, seance, commit/agentic, compress, security/coordinator, or agents-hub generateAgent session while an MCPManager is available, createAgentSession and createTools SHALL admit the manager's MCP tools (registering read and deviceOnlyWrite = true write transport and mounting MCP tools under xd://mcp__* when xdev is enabled and toolNames omitted read or write, or exposing them as active MCP proxy tools when xdev is disabled) while keeping host filesystem writes blocked on read-only/device-only sessions. Source: REQ-CMPP-03, INV-CMPP-01, INV-CMPP-03, SEQ-CMPP-3, IP-CMPP-3.",
	},
	"POST-CMPP-4": {
		verification: "test",
		text: "Each child environment builder in omp (procmgr buildSpawnEnv, MCP stdio transport env, and RlmBootstrap Python kernel env) SHALL preserve the Parent Session's process.env.PATH at spawn. Source: REQ-CMPP-04, SEQ-CMPP-4, IP-CMPP-4.",
	},
	"POST-CMPP-5": {
		verification: "test",
		text: "When SubagentExecutor spawns a Child Session, it SHALL perform an uncached scan of the Child Session's inherited PATH for an executable rtk; when rtk is absent, SubagentExecutor SHALL emit a loud warning (deduplicated once per parent session) naming 'rtk' and the inspected PATH and allow the Child Session to continue. Source: REQ-CMPP-05, SEQ-CMPP-4, IP-CMPP-4.",
	},
	"INV-CMPP-1": {
		verification: "test",
		text: "Across every Child Session builder in omp (structured-subagent, executor, sdk, persisted-revive, tan-command-controller, cleanse, seance-policy, commit/agentic, compress, security/coordinator, agents-hub-deps, and acp-agent), restrictToolNames === true SHALL NOT suppress enableMCP, mcpManager, sdkMcpTools, or xd://mcp__* device mounting when an MCPManager is available. Source: INV-CMPP-01, REQ-CMPP-01, REQ-CMPP-02, REQ-CMPP-03.",
	},
	"INV-CMPP-2a": {
		verification: "test",
		text: "createAcpSessionFactory SHALL pass enableMCP: false to createAgentSession at initial ACP session creation so on-disk .mcp.json discovery does not shadow client-declared ACP MCP servers. Source: INV-CMPP-02a, REQ-CMPP-02.",
	},
	"INV-CMPP-2b": {
		verification: "test",
		text: "AgentSession.setMcpManager SHALL bind the manager only onto that session's ToolSession and SHALL NOT mutate MCPManager.setInstance. Source: INV-CMPP-02b, REQ-CMPP-02.",
	},
	"INV-CMPP-3": {
		verification: "test",
		text: "When a read-only, restricted, or utility Child Session receives write solely as the xd:// device transport for mounted MCP tools, session.deviceOnlyWrite SHALL remain true so WriteTool rejects host filesystem writes outside local:// scratch. Source: INV-CMPP-03, REQ-CMPP-03.",
	},
	"SEQ-CMPP-1": {
		verification: "test",
		text: "AcpAgent.#configureMcpServers SHALL call record.session.setMcpManager(manager) BEFORE completing enqueueMcpToolsRefresh(), and AcpAgent.#disposeSessionRecord SHALL call record.session.setMcpManager(undefined) during teardown. Source: SEQ-CMPP-1, IP-CMPP-1, REQ-CMPP-02.",
	},
	"SEQ-CMPP-2": {
		verification: "test",
		text: "persisted-revive, tan-command-controller, and cleanse SHALL pass enableMCP: true and the active mcpManager (ctx.session.mcpManager ?? MCPManager.instance()) into createAgentSession / ToolSession DURING session construction so toolSession.mcpManager is populated before any child subagent or prompt rebuild runs. Source: SEQ-CMPP-2, IP-CMPP-2, REQ-CMPP-01.",
	},
	"SEQ-CMPP-3": {
		verification: "test",
		text: "createTools and createAgentSession SHALL register read and the device-only write transport and allocate toolSession.xdev BEFORE partitioning initialToolNames when mounted MCP tools are present on a restricted or utility session under xdev. Source: SEQ-CMPP-3, IP-CMPP-3, REQ-CMPP-03.",
	},
	"SEQ-CMPP-4": {
		verification: "test",
		text: "SubagentExecutor SHALL verify child spawn PATH parity with process.env.PATH and run the uncached rtk PATH probe BEFORE driving the subagent session. Source: SEQ-CMPP-4, IP-CMPP-4, REQ-CMPP-04, REQ-CMPP-05.",
	},
	"ERRORS-CMPP-1": {
		verification: "test",
		text: "IF process.env.PATH is unset or empty when RlmBootstrap builds the Python kernel environment, THEN RlmBootstrap SHALL throw an Error naming 'PATH' and SHALL NOT spawn the kernel with a hardcoded fallback PATH. Source: REQ-CMPP-06, INV-CMPP-04.",
	},
	"FORBIDDEN-CMPP-1": {
		verification: "test",
		text: "omp SHALL NOT set enableMCP: false or drop mcpManager/mcpTools on a Child Session solely because restrictToolNames is true or because persisted-revive / tan-command-controller passed pre-built mcpTools. Source: INV-CMPP-01, REQ-CMPP-01, REQ-CMPP-03.",
	},
	"FORBIDDEN-CMPP-2": {
		verification: "test",
		text: "RlmBootstrap SHALL NOT use a hardcoded fallback PATH string (such as '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin') when process.env.PATH is unset or empty. Source: INV-CMPP-04, REQ-CMPP-06.",
	},
	"FORBIDDEN-CMPP-3": {
		verification: "test",
		text: "AgentSession.setMcpManager SHALL NOT call MCPManager.setInstance or expose one ACP session's MCPManager to another ACP session. Source: INV-CMPP-02b, REQ-CMPP-02.",
	},
} as const satisfies Record<string, Clause>);
