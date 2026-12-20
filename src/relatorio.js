// A auditoria não deve chamar calcularFrete novamente.
// Uma mudança na política atual não altera cobranças históricas.
export function somarFretesCobrados(pedidos) {
  return pedidos.reduce((total, pedido) => total + pedido.frete, 0);
}
