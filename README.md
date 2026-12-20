# SpannerCG • Impacto de uma mudança no frete

Se o limite de frete grátis subir de R$ 200 para R$ 250, quais fluxos precisam de testes?

O checkout web e o app passam pela cotação. A simulação de troca chama a regra diretamente. Já o relatório histórico apenas soma valores cobrados. Ele menciona a função em um comentário e aparece numa busca textual, mas fica fora da cadeia de chamadas.

```mermaid
flowchart TD
  W["checkoutWeb"] --> P["cotarPedido"]
  A["checkoutApp"] --> P
  P --> F["calcularFrete"]
  T["simularTroca"] --> F
  style F fill:#095d81,color:#fff
```

## Executar em dois minutos

Use Node.js 22.16+ e npm. Validado no Node.js 24.24.0.

```sh
git clone https://github.com/fernandodeandradebr/spannercg-poc.git
cd spannercg-poc
npm ci
npm test
npm run demo
npm run demo -- cotarPedido
```

Compare com `git grep -n calcularFrete -- src`. A busca literal encontra o comentário em relatorio.js e omite canais.js. O grafo recupera os dois canais por meio de cotarPedido. Experimente trocar o limite em src/frete.js e repetir os testes para ver quais expectativas de negócio mudam.

## O que foi medido

| Consulta de impacto | Arquivos selecionados | Tokens de código | Redução sobre 292 |
| --- | ---: | ---: | ---: |
| Todos os arquivos de src | 5 | 292 | — |
| calcularFrete | 4 | 230 | 21,2% |
| cotarPedido | 2 | 104 | 64,4% |

A segunda consulta é mais estreita. Ela identifica quem chama a cotação. Para entender a implementação da cotação também seria preciso seguir as chamadas no sentido oposto.

[impact.js](impact.js) usa CodeGraph do pacote oficial @google-cloud/spannercg 0.1.19. Cada consulta cria um índice local temporário dos arquivos JS na raiz de src e o apaga ao terminar. A busca em largura percorre arestas calls em sentido inverso, ignora imports e mantém um caminho mínimo por função. O exemplo exige nomes únicos. Chamadas dinâmicas podem escapar à análise estática.

Contamos arquivos inteiros, com o nome de cada arquivo em comentário, usando o200k_base. A comparação toma como referência ler todo o exemplo. Indexar ainda exige ler os cinco arquivos. A medição exclui prompts, protocolo, saída do modelo, cache e custo de indexação. Não houve chamada de LLM nem medição de fatura. A amostra é sintética e pequena.

## Usar com um agente via MCP

[mcp.js](mcp.js) é um adaptador próprio via stdio. A ferramenta impacto_frete aceita apenas um identificador e devolve caminhos de chamadas, arquivos, linhas e contagens. O quinto teste inicia um servidor real e usa o SDK MCP para consultar a ferramenta. Para um cliente que aceita mcpServers, ajuste o caminho absoluto e incorpore esta entrada à configuração existente.

```json
{
  "mcpServers": {
    "frete-spannercg": {
      "command": "node",
      "args": ["/caminho/absoluto/spannercg-poc/mcp.js"]
    }
  }
}
```

> Use impacto_frete com o símbolo calcularFrete. Separe dependências diretas e indiretas, indique os arquivos e sugira testes para a mudança de R$ 200 para R$ 250.

## Grafo compartilhado

A demo local dispensa GCP, Docker e credenciais. Para avaliar persistência e a ferramenta oficial spannercg_explore, siga o [guia do SpannerCG](https://github.com/cloudspannerecosystem/spannercg) com Spanner Omni ou uma instância Google Cloud autorizada. Essa etapa é opcional e não foi executada aqui. Revise custos, permissões e a política de armazenamento de código antes de indexar projetos reais.

[Experimentos publicados pelo Google Cloud](https://cloud.google.com/blog/products/databases/cut-ai-coding-agent-token-costs-with-code-graphs-on-spanner)
