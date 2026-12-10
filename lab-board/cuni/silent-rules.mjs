/**
 * Silent-error rules for money, time, and crypto amounts.
 *
 * Contract: `silentErrors(source)` coerces nullish input to empty text
 * and always returns an array of `{ rule, detail }` findings (possibly
 * empty). Rules are regex heuristics, not parsing: a finding prompts a
 * human/agent review, and a clean scan proves nothing beyond "no pattern
 * matched". The function is pure (no I/O, no state), so re-running the
 * same input always returns identical findings.
 *
 * Rules: `money-float` (money word + decimal literal without an exact
 * money type), `time-local` (`new Date()` with no timezone/UTC handling),
 * `crypto-float` (crypto unit written as a float).
 */
export function silentErrors(source) {
  const text = String(source || "");
  const findings = [];
  const money = /\b(usd|price|amount|balance|fee)\b/i.test(text);
  const floatLiteral = /\b\d+\.\d+\b/.test(text);
  const exactMoney = /\b(bigint|Decimal|cents)\b/.test(text);
  if (money && floatLiteral && !exactMoney) {
    findings.push({
      rule: "money-float",
      detail: "A money field uses a decimal literal without bigint, Decimal, or cents.",
    });
  }
  if (/\bnew Date\(/.test(text) && !/timeZone|toISOString|UTC/.test(text)) {
    findings.push({
      rule: "time-local",
      detail: "new Date() has no timezone or UTC conversion.",
    });
  }
  if (/\b(wei|lamports|satoshi|token_amount)\b/i.test(text) && floatLiteral) {
    findings.push({
      rule: "crypto-float",
      detail: "A crypto amount is written as a float.",
    });
  }
  return findings;
}
