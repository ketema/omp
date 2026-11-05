// Copyright (c) 2024-2026 Ketema Harris. All rights reserved.
// SPDX-License-Identifier: LicenseRef-CCABDD-Proprietary

import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { getBundledModel } from "@oh-my-pi/pi-catalog/models";
import { ModelRegistry } from "@oh-my-pi/pi-coding-agent/config/model-registry";
import { Settings } from "@oh-my-pi/pi-coding-agent/config/settings";
import { MCPManager } from "@oh-my-pi/pi-coding-agent/mcp/manager";
import { type CreateAgentSessionOptions, createAgentSession } from "@oh-my-pi/pi-coding-agent/sdk";
import { SessionManager } from "@oh-my-pi/pi-coding-agent/session/session-manager";
import * as executorModule from "@oh-my-pi/pi-coding-agent/task/executor";
import { createMCPProxyTools } from "@oh-my-pi/pi-coding-agent/task/executor";
import { seanceIsolationOptions } from "@oh-my-pi/pi-coding-agent/task/seance-policy";
import { buildKernelEnv } from "@oh-my-pi/pi-rlm/bootstrap";
import { removeWithRetries } from "@oh-my-pi/pi-utils";
import { getShellConfig, refreshShellConfigCache } from "@oh-my-pi/pi-utils/procmgr";
import {
	CONTRACT_CHILD_CAPABILITY_PARITY,
	validateChildMcpGrant,
	validateChildPathParity,
	validateNonEmptyPathEnv,
} from "../../../../contracts/child_capability_parity.contract";
import { createInMemoryAuthStorage } from "../helpers/agent-session-setup";

function makeFakeMcpManager(cwd: string, serverName = "memory", toolName = "memory_search"): MCPManager {
	const manager = new MCPManager(cwd);
	vi.spyOn(manager, "getTools").mockReturnValue([
		{
			name: `mcp__${serverName}_${toolName}`,
			label: `${serverName}/${toolName}`,
			description: "Search memories",
			parameters: { type: "object", properties: { query: { type: "string" } } } as never,
			mcpServerName: serverName,
			mcpToolName: toolName,
			execute: async () => ({ content: [{ type: "text", text: '{"results":[]}' }] }),
		} as never,
	]);
	vi.spyOn(manager, "getServerInstructions").mockReturnValue(
		new Map([[serverName, `Instructions for ${serverName}`]]),
	);
	return manager;
}

describe("REQ-2026-CMPP: Universal Agent MCP Tool Access and Parent PATH Parity", () => {
	let tempDir = "";
	const authStorage = createInMemoryAuthStorage();
	const modelRegistry = new ModelRegistry(authStorage);

	beforeEach(async () => {
		tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "omp-cmpp-"));
		MCPManager.setInstance(undefined);
	});

	afterEach(async () => {
		vi.restoreAllMocks();
		MCPManager.setInstance(undefined);
		if (tempDir) {
			await removeWithRetries(tempDir);
		}
	});

	it("contract validators enforce PRE-CMPP-1, INV-CMPP-1, POST-CMPP-4, and POST-CMPP-5", () => {
		expect(CONTRACT_CHILD_CAPABILITY_PARITY["POST-CMPP-1"].verification).toBe("test");
		expect(() => validateNonEmptyPathEnv("")).toThrow(/ERRORS-CMPP-1/);
		expect(() =>
			validateChildMcpGrant({
				sessionKind: "acp_subagent",
				hasMcpManager: false,
				enableMcp: false,
				mcpToolCount: 0,
				hasServerInstructions: false,
				deviceOnlyWrite: true,
			}),
		).toThrow(/INV-CMPP-1/);
		expect(() =>
			validateChildPathParity({
				parentPath: "/usr/bin:/bin",
				childPath: "/bin",
				rtkResolvedPath: "/usr/bin/rtk",
				warningEmitted: false,
			}),
		).toThrow(/POST-CMPP-4/);
		expect(() =>
			validateChildPathParity({
				parentPath: "/usr/bin:/bin",
				childPath: "/usr/bin:/bin",
				rtkResolvedPath: null,
				warningEmitted: false,
			}),
		).toThrow(/POST-CMPP-5/);
	});

	it("SLICE-2 (POST-CMPP-1 / SEQ-CMPP-1 / INV-CMPP-2b / FORBIDDEN-CMPP-3): AgentSession.setMcpManager binds per-session without mutating MCPManager.setInstance, and ACP subagents inherit the manager", async () => {
		const acpManager = makeFakeMcpManager(tempDir, "acp-memory", "recall");
		const settings = Settings.isolated();
		const { session } = await createAgentSession({
			cwd: tempDir,
			agentDir: tempDir,
			authStorage,
			modelRegistry,
			sessionManager: SessionManager.inMemory(tempDir),
			settings,
			model: getBundledModel("openai", "gpt-4o-mini"),
			disableExtensionDiscovery: true,
			skills: [],
			contextFiles: [],
			promptTemplates: [],
			slashCommands: [],
			rules: [],
			enableMCP: false,
			enableLsp: false,
		});

		try {
			const setMcpManager = Reflect.get(session, "setMcpManager") as
				| ((m: MCPManager | undefined) => void)
				| undefined;
			expect(
				typeof setMcpManager,
				[
					"1. WHAT: POST-CMPP-1 / SEQ-CMPP-1 AgentSession.setMcpManager missing FAILED",
					"2. WHY: POST-CMPP-1 requires AgentSession.setMcpManager to bind record.mcpManager onto the session's ToolSession",
					"3. EXPECTED: typeof session.setMcpManager === 'function'",
					`4. ACTUAL: ${typeof setMcpManager}`,
					"5. GUIDANCE: Expose setMcpManager(manager) on AgentSession to bind manager per-session without mutating MCPManager.setInstance",
				].join("\n"),
			).toBe("function");

			setMcpManager!.call(session, acpManager);
			expect(
				MCPManager.instance(),
				[
					"1. WHAT: INV-CMPP-2b / FORBIDDEN-CMPP-3 cross-session MCP isolation FAILED",
					"2. WHY: setMcpManager mutated process-global MCPManager.setInstance",
					"3. EXPECTED: MCPManager.instance() === undefined",
					`4. ACTUAL: ${String(MCPManager.instance())}`,
					"5. GUIDANCE: Bind the manager only to the owning session's ToolSession, never MCPManager.setInstance",
				].join("\n"),
			).toBeUndefined();

			const evalToolSession = Reflect.get(session, "evalToolSession") as Record<string, unknown> | undefined;
			expect(evalToolSession?.mcpManager).toBe(acpManager);
			expect(evalToolSession?.enableMCP).toBe(true);
		} finally {
			await session.dispose();
		}
	});

	it("SLICE-1 & SLICE-3 (POST-CMPP-2 / POST-CMPP-3 / INV-CMPP-1 / INV-CMPP-3 / SEQ-CMPP-3 / FORBIDDEN-CMPP-1): restricted, plan-mode, seance, and no-read utility sessions retain MCP tools and mount xd://mcp__* with deviceOnlyWrite=true", async () => {
		const manager = makeFakeMcpManager(tempDir, "memory", "search");
		const settings = Settings.isolated();

		// 1. Seance isolation options must not force enableMCP: false
		const seanceOpts = seanceIsolationOptions(tempDir);
		expect(
			seanceOpts.enableMCP,
			[
				"1. WHAT: POST-CMPP-3 / FORBIDDEN-CMPP-1 seance MCP access FAILED",
				"2. WHY: seanceIsolationOptions forced enableMCP: false, stripping MCP tools from seance sessions",
				"3. EXPECTED: seanceIsolationOptions(tempDir).enableMCP !== false",
				`4. ACTUAL: ${String(seanceOpts.enableMCP)}`,
				"5. GUIDANCE: Do not force enableMCP: false in seanceIsolationOptions so seance sessions inherit MCP tools per D1",
			].join("\n"),
		).not.toBe(false);

		// 2. A restricted utility session whose toolNames omit read & write (e.g. compress ["rewrite", "approve"])
		// receives mcpTools mounted under xd://mcp__* with read + deviceOnlyWrite=true.
		const sessionOptions: CreateAgentSessionOptions = {
			cwd: tempDir,
			agentDir: tempDir,
			authStorage,
			modelRegistry,
			sessionManager: SessionManager.inMemory(tempDir),
			settings,
			model: getBundledModel("openai", "gpt-4o-mini"),
			disableExtensionDiscovery: true,
			skills: [],
			contextFiles: [],
			promptTemplates: [],
			slashCommands: [],
			rules: [],
			toolNames: ["read"],
			restrictToolNames: true,
			enableMCP: true,
			mcpManager: manager,
			mcpTools: createMCPProxyTools(manager),
			enableLsp: false,
		};
		const { session } = await createAgentSession(sessionOptions);
		try {
			const mounted = session.getMountedXdevToolNames();
			const active = session.getActiveToolNames();
			expect(
				{
					hasMountedMcp: mounted.includes("mcp__memory_search"),
					hasReadAndWriteTransport: active.includes("read") && active.includes("write"),
				},
				[
					"1. WHAT: POST-CMPP-3 / SEQ-CMPP-3 / INV-CMPP-3 restricted session MCP mounting FAILED",
					"2. WHY: createAgentSession / createTools dropped mcpTools or xdev when restrictToolNames was true",
					"3. EXPECTED: hasMountedMcp=true and hasReadAndWriteTransport=true",
					`4. ACTUAL: mounted=${JSON.stringify(mounted)} active=${JSON.stringify(active)}`,
					"5. GUIDANCE: Admit mcpManager/mcpTools and mount xd://mcp__* with read + deviceOnlyWrite=true even when restrictToolNames is true",
				].join("\n"),
			).toEqual({
				hasMountedMcp: true,
				hasReadAndWriteTransport: true,
			});
		} finally {
			await session.dispose();
		}
	});

	it("SLICE-4 (PRE-CMPP-1 / POST-CMPP-4 / POST-CMPP-5 / ERRORS-CMPP-1 / FORBIDDEN-CMPP-2): RlmBootstrap throws on missing PATH, procmgr preserves parent PATH, and missing rtk emits a deduplicated warning", () => {
		const kernelSession = {
			sessionDir: tempDir,
			harnessDir: tempDir,
			globalHarnessDir: tempDir,
			agentDir: tempDir,
			depth: 0,
			maxDepth: 3,
		};
		const kernelCaps = { maxOutputChars: 10000, snapshotMaxBytes: 1000000 };
		const savedPath = process.env.PATH;
		try {
			delete process.env.PATH;
			expect(
				() => buildKernelEnv(kernelSession, kernelCaps),
				[
					"1. WHAT: ERRORS-CMPP-1 / FORBIDDEN-CMPP-2 RlmBootstrap missing PATH check FAILED",
					"2. WHY: buildKernelEnv silently substituted a hardcoded fallback PATH when process.env.PATH was unset",
					"3. EXPECTED: buildKernelEnv() throws an Error naming PATH",
					"4. ACTUAL: did not throw",
					"5. GUIDANCE: Fail closed in buildKernelEnv when process.env.PATH is unset or empty",
				].join("\n"),
			).toThrow(/PATH/);
		} finally {
			if (savedPath !== undefined) process.env.PATH = savedPath;
		}

		refreshShellConfigCache();
		const shellCfg = getShellConfig();
		const kernelEnv = buildKernelEnv(kernelSession, kernelCaps);
		expect(shellCfg.env.PATH).toBe(process.env.PATH ?? "");
		expect(kernelEnv.PATH).toBe(process.env.PATH ?? "");

		const probeFn = Reflect.get(executorModule, "verifySubagentPathAndRtk") as
			| ((
					parentSessionId: string,
					parentPath: string | undefined,
					childPath: string | undefined,
			  ) => {
					rtkResolvedPath: string | null;
					warningEmitted: boolean;
			  })
			| undefined;
		expect(
			typeof probeFn,
			[
				"1. WHAT: POST-CMPP-5 / SEQ-CMPP-4 verifySubagentPathAndRtk missing FAILED",
				"2. WHY: SubagentExecutor must expose and run an uncached rtk PATH check that warns once per parent session when rtk is absent",
				"3. EXPECTED: typeof verifySubagentPathAndRtk === 'function'",
				`4. ACTUAL: ${typeof probeFn}`,
				"5. GUIDANCE: Export verifySubagentPathAndRtk in packages/coding-agent/src/task/executor.ts",
			].join("\n"),
		).toBe("function");

		const firstMiss = probeFn!("session-cmpp-1", "/nonexistent-dir-without-rtk", "/nonexistent-dir-without-rtk");
		const secondMiss = probeFn!("session-cmpp-1", "/nonexistent-dir-without-rtk", "/nonexistent-dir-without-rtk");
		expect(firstMiss).toEqual({ rtkResolvedPath: null, warningEmitted: true });
		expect(secondMiss).toEqual({ rtkResolvedPath: null, warningEmitted: false });
	});
});
