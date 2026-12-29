#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { FanoutRelayApi, requireApiKey } from "./api.js";
import { createServer } from "./server.js";

async function main() {
  const api = new FanoutRelayApi(requireApiKey());
  const server = createServer(api);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
