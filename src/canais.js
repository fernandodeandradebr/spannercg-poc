import { cotarPedido } from "./pedido.js";

export function checkoutWeb(subtotal) {
  return cotarPedido(subtotal).total;
}

export function checkoutApp(subtotal) {
  return cotarPedido(subtotal).total;
}
