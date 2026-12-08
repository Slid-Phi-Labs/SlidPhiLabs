/**
 * residual-governance — PUBLIC STUB ONLY
 * Slid Phi Labs commercial product
 * Real engine is not included in this package.
 */

const MSG = `
residual-governance is a commercial product of Slid Phi Labs.
This npm package is a STUB ONLY and does not contain the residual-governance engine.

Commercial access / licensing:
  https://www.slidphilabs.com
  (Try Gate or Stripe offers)

Patent: Docket SLID-PHI-ZRQC-CDDG-001
`.trim();

export function createGate() {
  console.warn(MSG);
  return {
    check() {
      throw new Error('residual-governance: real engine not present in public stub. Obtain a commercial license.');
    },
    last: null,
    log: () => [],
  };
}

export function withGovernance() {
  console.warn(MSG);
  return async function blocked() {
    throw new Error('residual-governance: real engine not present in public stub. Obtain a commercial license.');
  };
}

export default { createGate, withGovernance };
