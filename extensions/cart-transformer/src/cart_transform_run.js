// @ts-check

/**
 * @typedef {import("../generated/api").CartTransformRunInput} CartTransformRunInput
 * @typedef {import("../generated/api").CartTransformRunResult} CartTransformRunResult
 */

/**
 * Parses the add-on amount from a property value string.
 * Supports formats like "Basic Protection [ +$10.00 ]", "Yes [ +$5.00 ]" → returns the number.
 * @param {string | null | undefined} value
 * @returns {number}
 */
function parseAmount(value) {
  if (!value) return 0;
  const match = value.match(/\+\$?([\d.]+)/);
  return match ? parseFloat(match[1]) : 0;
}

/**
 * @param {CartTransformRunInput} input
 * @returns {CartTransformRunResult}
 */
export function cartTransformRun(input) {
  const operations = [];

  for (const line of input.cart.lines) {
    const merchandise = line.merchandise;
    if (!("id" in merchandise)) continue;

    // Sum amounts from all add-on properties
    const protectionAmount  = parseAmount(line.shippingProtection?.value);
    const signatureAmount   = parseAmount(line.signatureRequired?.value);
    const fragileAmount     = parseAmount(line.fragileHandling?.value);
    const seatOptionsAmount = parseAmount(line.seatOptionsTotal?.value);
    const baseConfigAmount  = parseAmount(line.baseConfigTotal?.value);

    const totalExtra = protectionAmount + signatureAmount + fragileAmount + seatOptionsAmount + baseConfigAmount;
    if (totalExtra <= 0) continue;

    const originalAmount = parseFloat(line.cost.amountPerQuantity.amount);
    const newAmount = (originalAmount + totalExtra).toFixed(2);

    // lineUpdate overrides the price of the existing cart line directly.
    operations.push({
      lineUpdate: {
        cartLineId: line.id,
        price: {
          adjustment: {
            fixedPricePerUnit: {
              amount: newAmount,
            },
          },
        },
      },
    });
  }

  return { operations };
}
