const TOLERANCE_PERCENT = 0.01;

export function shouldReconcile(
  lineItemsSum: number,
  transactionTotal: number
): boolean {
  const tolerance = transactionTotal * TOLERANCE_PERCENT;
  return Math.abs(lineItemsSum - transactionTotal) <= tolerance;
}
