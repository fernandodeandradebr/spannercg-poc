import { calcularFrete } from "./frete.js";

export function cotarPedido(subtotal) {
  const frete = calcularFrete(subtotal);
  return { subtotal, frete, total: subtotal + frete };
}
