import test from "node:test";
import assert from "node:assert/strict";
import { analyze, trace } from "./impact.js";
import { checkoutApp, checkoutWeb } from "./src/canais.js";
import { simularTroca } from "./src/troca.js";
import { somarFretesCobrados } from "./src/relatorio.js";

test("os dois canais e a troca respeitam o limite de R$ 200", () => {
  for (const checkout of [checkoutWeb, checkoutApp]) {
    assert.equal(checkout(19999), 21499);
    assert.equal(checkout(20000), 20000);
    assert.throws(() => checkout(-1), RangeError);
  }
  assert.equal(simularTroca(19999), 1500);
  assert.equal(simularTroca(20000), 0);
  assert.equal(somarFretesCobrados([{frete: 800}, {frete: 100}]), 900);
});

test("SpannerCG encontra chamadas e ignora menção em comentário", async () => {
  const result = await analyze("calcularFrete");
  assert.deepEqual(result.paths.map(p => p.map(s => s.split(" ")[0])), [
    ["calcularFrete"],
    ["cotarPedido", "calcularFrete"],
    ["simularTroca", "calcularFrete"],
    ["checkoutApp", "cotarPedido", "calcularFrete"],
    ["checkoutWeb", "cotarPedido", "calcularFrete"]
  ]);
  assert.deepEqual(result.files, ["canais.js", "frete.js", "pedido.js", "troca.js"]);
  assert.ok(result.selectedTokens > 0 && result.selectedTokens < result.allTokens);
});

test("símbolo ausente gera erro explícito", async () => {
  await assert.rejects(analyze("inexistente"), /encontrei 0/);
});

test("ciclos terminam e imports não contam como chamadas", async () => {
  const fn = id => ({id, name: id, kind: "function"});
  const graph = {
    getNodesByName: () => [fn("a")],
    getCallers: id => [
      {node: fn(id === "a" ? "b" : "a"), edge: {kind: "calls"}},
      {node: fn("c"), edge: {kind: "imports"}}
    ]
  };
  assert.equal((await trace(graph, "a")).length, 2);
});

test("MCP via stdio consulta o grafo e rejeita caminhos", async () => {
  const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
  const { StdioClientTransport } = await import("@modelcontextprotocol/sdk/client/stdio.js");
  const { fileURLToPath } = await import("node:url");
  const client = new Client({ name: "teste", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(new URL("./mcp.js", import.meta.url))]
  });
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.equal(tools[0].name, "impacto_frete");
    const call = simbolo => client.callTool({ name: "impacto_frete", arguments: { simbolo } });
    const result = await call("cotarPedido");
    assert.deepEqual(JSON.parse(result.content[0].text).files, ["canais.js", "pedido.js"]);
    assert.equal((await call("../arquivo")).isError, true);
  } finally {
    await client.close();
  }
});
