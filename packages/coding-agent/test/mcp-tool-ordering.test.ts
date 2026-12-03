import { describe, expect, it } from "bun:test";
import * as path from "node:path";
import { MCPManager, sortMCPToolsByName } from "@oh-my-pi/pi-coding-agent/mcp/manager";
import type { MCPStdioServerConfig } from "@oh-my-pi/pi-coding-agent/mcp/types";
// `sortMCPToolsByName` is the cache-stability invariant: Anthropic prompt caching
// keys on byte-identical tool definitions, so the tools array sent to the API
// must be byte-stable across MCP server connect / reconnect / refresh cycles.
// These tests defend that invariant directly because the production call sites
// (initial discovery and `#replaceServerTools`) are heavy to exercise without
// mock transports.

describe("sortMCPToolsByName", () => {
	it("orders tools lexicographically by name", () => {
		const tools = [
			{ name: "mcp__nucleus_searchCode" },
			{ name: "mcp__glean_chat" },
			{ name: "mcp__atlassian_get_issue" },
		];
		sortMCPToolsByName(tools);
		expect(tools.map(t => t.name)).toEqual([
			"mcp__atlassian_get_issue",
			"mcp__glean_chat",
			"mcp__nucleus_searchCode",
		]);
	});

	it("produces identical output regardless of insertion order", () => {
		// Simulates the multi-server reconnect bug: depending on which MCP server
		// reconnected most recently, the same set of tools could land in different
		// orders in `#tools`. After sorting, the array bytes are identical.
		const orderA = sortMCPToolsByName([
			{ name: "mcp__nucleus_a" },
			{ name: "mcp__nucleus_b" },
			{ name: "mcp__glean_x" },
			{ name: "mcp__glean_y" },
		]);
		const orderB = sortMCPToolsByName([
			{ name: "mcp__glean_x" },
			{ name: "mcp__glean_y" },
			{ name: "mcp__nucleus_a" },
			{ name: "mcp__nucleus_b" },
		]);
		expect(orderA.map(t => t.name)).toEqual(orderB.map(t => t.name));
	});

	it("mutates the input array in place and returns the same reference", () => {
		const tools = [{ name: "b" }, { name: "a" }];
		const result = sortMCPToolsByName(tools);
		expect(result).toBe(tools);
		expect(tools.map(t => t.name)).toEqual(["a", "b"]);
	});
});

describe("sortMCPToolsByName with serverOrder (ketema/omp#85)", () => {
	it("orders tools by configured server rank first, then lexicographically by tool name within each server", () => {
		const serverOrder = new Map<string, number>([
			["ccabdd-state-machine", 0],
			["memory", 1],
			["grafana-mcp", 2],
		]);
		const tools = [
			{ name: "mcp__grafana_mcp_z_query", mcpServerName: "grafana-mcp" },
			{ name: "mcp__grafana_mcp_a_alert", mcpServerName: "grafana-mcp" },
			{ name: "mcp__memory_search", mcpServerName: "memory" },
			{ name: "mcp__memory_list", mcpServerName: "memory" },
			{ name: "mcp__ccabdd_state_machine_set_state", mcpServerName: "ccabdd-state-machine" },
			{ name: "mcp__ccabdd_state_machine_get_state", mcpServerName: "ccabdd-state-machine" },
		];
		sortMCPToolsByName(tools, serverOrder);
		expect(tools.map(t => t.name)).toEqual([
			"mcp__ccabdd_state_machine_get_state",
			"mcp__ccabdd_state_machine_set_state",
			"mcp__memory_list",
			"mcp__memory_search",
			"mcp__grafana_mcp_a_alert",
			"mcp__grafana_mcp_z_query",
		]);
	});

	it("produces identical output regardless of insertion order when serverOrder is supplied", () => {
		const serverOrder = new Map<string, number>([
			["zebra-server", 0],
			["alpha-server", 1],
		]);
		const orderA = sortMCPToolsByName(
			[
				{ name: "mcp__alpha_server_a", mcpServerName: "alpha-server" },
				{ name: "mcp__zebra_server_b", mcpServerName: "zebra-server" },
				{ name: "mcp__zebra_server_a", mcpServerName: "zebra-server" },
			],
			serverOrder,
		);
		const orderB = sortMCPToolsByName(
			[
				{ name: "mcp__zebra_server_a", mcpServerName: "zebra-server" },
				{ name: "mcp__alpha_server_a", mcpServerName: "alpha-server" },
				{ name: "mcp__zebra_server_b", mcpServerName: "zebra-server" },
			],
			serverOrder,
		);
		expect(orderA.map(t => t.name)).toEqual([
			"mcp__zebra_server_a",
			"mcp__zebra_server_b",
			"mcp__alpha_server_a",
		]);
		expect(orderA.map(t => t.name)).toEqual(orderB.map(t => t.name));
	});

	it("places unconfigured servers after configured servers in lexicographical order", () => {
		const serverOrder = new Map<string, number>([["memory", 0]]);
		const tools = [
			{ name: "mcp__beta_tool", mcpServerName: "beta" },
			{ name: "mcp__alpha_tool", mcpServerName: "alpha" },
			{ name: "mcp__memory_recall", mcpServerName: "memory" },
		];
		sortMCPToolsByName(tools, serverOrder);
		expect(tools.map(t => t.name)).toEqual([
			"mcp__memory_recall",
			"mcp__alpha_tool",
			"mcp__beta_tool",
		]);
	});
});

describe("MCPManager.connectServers preserves configured server key order (ketema/omp#85)", () => {
	it("orders tools by configs key order even when a later-configured server connects first and sorts earlier alphabetically", async () => {
		const fixturePath = path.join(import.meta.dir, "fixtures", "readiness-mcp.ts");
		const manager = new MCPManager(import.meta.dir);
		const configs: Record<string, MCPStdioServerConfig> = {
			"zebra-first": {
				type: "stdio",
				command: process.execPath,
				args: [fixturePath],
				env: { SRV_NAME: "zebra", DELAY_STARTUP: "80" },
			},
			"alpha-second": {
				type: "stdio",
				command: process.execPath,
				args: [fixturePath],
				env: { SRV_NAME: "alpha", DELAY_STARTUP: "0" },
			},
		};
		const source = { provider: "user", providerName: "user", path: "mcp.json", level: "user" as const };
		try {
			await manager.connectServers(configs, { "zebra-first": source, "alpha-second": source });
			const serverNames = manager.getTools().map(t => t.mcpServerName);
			expect(serverNames).toEqual(["zebra-first", "alpha-second"]);
		} finally {
			await manager.disconnectAll();
		}
	});
});
