import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { analyze } from "./impact.js";

const server = new McpServer({ name: "frete-spannercg", version: "1.0.0" });
server.registerTool("impacto_frete", {
  description: "Localiza chamadas diretas e indiretas de uma função do exemplo de frete.",
  inputSchema: { simbolo: z.string().regex(/^[A-Za-z_$][\w$]{0,99}$/) },
  annotations: { readOnlyHint: true }
}, async ({ simbolo }) => {
  const result = await analyze(simbolo);
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
});
await server.connect(new StdioServerTransport());
