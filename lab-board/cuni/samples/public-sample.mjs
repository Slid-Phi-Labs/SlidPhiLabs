/**
 * Public sample for @slidphi/cuni-silent-rules.
 * Run: node samples/public-sample.mjs  (from lab-board/cuni)
 */
import { silentErrors } from "../index.mjs";

const cases = [
  { label: "money float", source: "const price = 19.99" },
  { label: "money cents (clean)", source: "const priceCents = 1999" },
  { label: "time + crypto floats", source: "const t = new Date(); const lamports = 1.5" },
  { label: "UTC time (clean)", source: "const t = new Date().toISOString()" },
];

for (const row of cases) {
  const findings = silentErrors(row.source);
  console.log(row.label, "=>", findings.map((f) => f.rule));
}
