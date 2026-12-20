import { CodeGraph } from "@google-cloud/spannercg";
import { encode } from "gpt-tokenizer/encoding/o200k_base";
import { copyFile, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const source = new URL("./src/", import.meta.url);

// BFS reversa. Mantém um caminho mínimo por função, mesmo com ciclos.
export async function trace(graph, name) {
  const matches = (await graph.getNodesByName(name)).filter(n => n.kind === "function");
  if (matches.length !== 1) {
    throw new Error(`Esperava uma função chamada ${name}, encontrei ${matches.length}.`);
  }
  const [root] = matches;
  const seen = new Set([root.id]);
  const queue = [[root]];
  for (const path of queue) {
    const callers = await graph.getCallers(path[0].id, 1);
    callers.sort((a, b) => a.node.name.localeCompare(b.node.name));
    for (const { node, edge } of callers) {
      if (edge.kind !== "calls" || seen.has(node.id)) continue;
      seen.add(node.id);
      queue.push([node, ...path]);
    }
  }
  return queue;
}

export async function analyze(name) {
  const work = await mkdtemp(join(tmpdir(), "frete-cg-"));
  let graph;
  try {
    const files = (await readdir(source)).filter(f => f.endsWith(".js")).sort();
    for (const f of files) await copyFile(new URL(f, source), join(work, f));
    graph = await CodeGraph.init(work, { index: true });
    const paths = await trace(graph, name);
    const selected = new Set(paths.map(([node]) => node.filePath));
    const blocks = await Promise.all(files.map(async f =>
      `// ${f}\n${await readFile(join(work, f), "utf8")}`));
    const count = parts => encode(parts.join("\n")).length;
    return {
      paths: paths.map(path => path.map(n => `${n.name} (${n.filePath}:${n.startLine})`)),
      files: [...selected].sort(),
      allTokens: count(blocks),
      selectedTokens: count(blocks.filter((_, i) => selected.has(files[i])))
    };
  } finally {
    graph?.close();
    await rm(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const result = await analyze(process.argv[2] ?? "calcularFrete");
  for (const path of result.paths) console.log(path.join(" → "));
  console.log("Tokens de código (o200k_base)");
  console.table({ completo: result.allTokens, filtrado: result.selectedTokens });
}
