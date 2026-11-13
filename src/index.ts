#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createTestformMcpServer } from "./server.js";

async function main() {
  const server = createTestformMcpServer();
  const transport = new StdioServerTransport();

  process.on("SIGINT", async () => {
    await server.close();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    await server.close();
    process.exit(0);
  });

  await server.connect(transport);
  console.error("Testform MCP server running on stdio transport.");
}

main().catch((err) => {
  console.error("Fatal error starting Testform MCP server:", err);
  process.exit(1);
});
