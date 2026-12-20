import { calcularFrete } from "./frete.js";

// Troca voluntária, com a mesma política de frete da venda.
export function simularTroca(valorNovoPedido) {
  return calcularFrete(valorNovoPedido);
}
