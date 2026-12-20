// Valores em centavos. Frete grátis a partir de R$ 200.
export function calcularFrete(subtotal) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new RangeError("Subtotal inválido");
  }
  return subtotal >= 20000 ? 0 : 1500;
}
